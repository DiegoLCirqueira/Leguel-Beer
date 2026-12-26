export interface AuthenticatedUser {
  id: string;
  email: string;
}

/** O token está ausente, malformado, expirado, adulterado ou de um tipo que a API não aceita. */
export class InvalidTokenError extends Error {
  constructor(reason: string) {
    super(`Token inválido: ${reason}`);
    this.name = "InvalidTokenError";
  }
}

/**
 * Não deu para validar o token porque o JWKS do provedor está fora do ar (prazo, rede ou 5xx) e não há
 * nenhuma chave em cache. Não é culpa do token: a API responde 503, e não 401, para o login não ser desfeito.
 */
export class JwksUnavailableError extends Error {
  constructor(reason: string) {
    super(`JWKS indisponível: ${reason}`);
    this.name = "JwksUnavailableError";
  }
}

/** Porta para validar o JWT do provedor de autenticação (Supabase Auth). */
export interface TokenVerifier {
  verify(token: string): Promise<AuthenticatedUser>;
}
