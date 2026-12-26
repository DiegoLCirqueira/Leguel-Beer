import { createPublicKey, verify, type JsonWebKey } from "node:crypto";
import {
  InvalidTokenError,
  JwksUnavailableError,
  type AuthenticatedUser,
  type TokenVerifier,
} from "../domain/token-verifier.js";

const CACHE_TTL_MS = 10 * 60_000;
const REFETCH_COOLDOWN_MS = 30_000;

interface Jwk extends JsonWebKey {
  kid?: string;
  alg?: string;
}

interface Header {
  alg?: string;
  kid?: string;
}

interface Claims {
  sub?: unknown;
  email?: unknown;
  exp?: unknown;
  nbf?: unknown;
  role?: unknown;
  iss?: unknown;
  aud?: unknown;
}

const isObject = (value: unknown): boolean =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** A chave tem de servir ao algoritmo do header: ES256 pede EC P-256, RS256 pede RSA, e um `alg` na chave tem de ser o mesmo. */
function matchesAlgorithm(jwk: Jwk, alg: string): boolean {
  if (jwk.alg !== undefined && jwk.alg !== alg) return false;
  return alg === "ES256" ? jwk.kty === "EC" && jwk.crv === "P-256" : jwk.kty === "RSA";
}

const decode = <T>(part: string): T => JSON.parse(Buffer.from(part, "base64url").toString()) as T;

/**
 * Depois de uma busca que falhou (prazo, rede ou 5xx) a próxima tentativa vem em poucos segundos, não no
 * intervalo cheio de 30 s: senão uma falha curta do Auth derrubaria todas as rotas autenticadas por meio minuto.
 */
export const JWKS_FAILURE_RETRY_MS = 3000;

/** Prazo da busca do JWKS: um Auth lento não pode prender a primeira requisição autenticada. */
export const JWKS_TIMEOUT_MS = 3000;

/**
 * Valida o JWT do Supabase Auth pelas chaves públicas do JWKS (cache em memória).
 * Aceita só chaves assimétricas (ES256 e RS256): o segredo compartilhado (HS256) é recusado.
 */
export class JwksTokenVerifier implements TokenVerifier {
  private keys: Jwk[] = [];
  private fetchedAt = 0;
  private retryAfter = 0;
  private lastFetchFailed = false;

  constructor(
    private readonly jwksUrl: string,
    private readonly issuer: string,
    private readonly fetchFn: typeof fetch = fetch,
    private readonly now: () => number = Date.now,
    private readonly timeoutMs: number = JWKS_TIMEOUT_MS,
  ) {}

  async verify(token: string): Promise<AuthenticatedUser> {
    const parts = token.split(".");
    if (parts.length !== 3) throw new InvalidTokenError("formato");
    const [headerPart, payloadPart, signaturePart] = parts as [string, string, string];

    let header: Header;
    let claims: Claims;
    try {
      header = decode<Header>(headerPart);
      claims = decode<Claims>(payloadPart);
    } catch {
      throw new InvalidTokenError("formato");
    }
    if (!isObject(header) || !isObject(claims)) throw new InvalidTokenError("formato");
    if (header.alg !== "ES256" && header.alg !== "RS256") throw new InvalidTokenError("algoritmo");

    const jwk = await this.findKey(header.kid);
    if (!jwk) throw new InvalidTokenError("chave desconhecida");
    if (!matchesAlgorithm(jwk, header.alg)) throw new InvalidTokenError("chave incompatível");

    const valid = verify(
      "sha256",
      Buffer.from(`${headerPart}.${payloadPart}`),
      header.alg === "ES256"
        ? { key: createPublicKey({ key: jwk, format: "jwk" }), dsaEncoding: "ieee-p1363" }
        : createPublicKey({ key: jwk, format: "jwk" }),
      Buffer.from(signaturePart, "base64url"),
    );
    if (!valid) throw new InvalidTokenError("assinatura");

    const nowSeconds = this.now() / 1000;
    if (typeof claims.exp !== "number" || claims.exp <= nowSeconds)
      throw new InvalidTokenError("expirado");
    if (typeof claims.nbf === "number" && claims.nbf > nowSeconds)
      throw new InvalidTokenError("ainda não válido");
    if (claims.iss !== this.issuer || claims.aud !== "authenticated")
      throw new InvalidTokenError("emissor ou audiência");
    if (claims.role !== "authenticated" || typeof claims.sub !== "string")
      throw new InvalidTokenError("não é de uma conta autenticada");

    // O produto só tem conta de e-mail e senha: token sem e-mail não é de uma conta nossa.
    if (typeof claims.email !== "string" || claims.email === "")
      throw new InvalidTokenError("sem e-mail");

    return { id: claims.sub, email: claims.email };
  }

  private async findKey(kid: string | undefined): Promise<Jwk | undefined> {
    const find = () => this.keys.find((k) => k.kid === kid);
    const age = this.now() - this.fetchedAt;
    const stale = age > CACHE_TTL_MS || (!find() && age > REFETCH_COOLDOWN_MS);
    if (stale && this.now() >= this.retryAfter) await this.refresh();
    const jwk = find();
    // Sem nenhuma chave em cache e com a última busca falhada, o problema é o Auth, não o token.
    if (!jwk && this.keys.length === 0 && this.lastFetchFailed)
      throw new JwksUnavailableError("sem chave em cache");
    return jwk;
  }

  /** Só uma busca bem-sucedida arma o intervalo cheio; a que falha arma só o curto. */
  private async refresh(): Promise<void> {
    try {
      const response = await this.fetchFn(this.jwksUrl, {
        signal: AbortSignal.timeout(this.timeoutMs),
      });
      if (!response.ok) throw new Error("JWKS indisponível");
      const body = (await response.json()) as { keys?: Jwk[] };
      this.keys = body.keys ?? [];
      this.fetchedAt = this.now();
      this.lastFetchFailed = false;
    } catch {
      // Sem JWKS novo não há chave nova: as já conhecidas seguem valendo e o token sem chave é recusado.
      this.retryAfter = this.now() + JWKS_FAILURE_RETRY_MS;
      this.lastFetchFailed = true;
    }
  }
}
