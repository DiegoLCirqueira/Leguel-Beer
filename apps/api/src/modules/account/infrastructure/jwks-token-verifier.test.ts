import { describe, expect, it } from "vitest";
import { createTestTokens } from "../../../common/testing/tokens.js";
import { InvalidTokenError, JwksUnavailableError } from "../domain/token-verifier.js";
import {
  JWKS_FAILURE_RETRY_MS,
  JWKS_TIMEOUT_MS,
  JwksTokenVerifier,
} from "./jwks-token-verifier.js";

const ISSUER = "http://127.0.0.1:54321/auth/v1";
const JWKS_URL = "http://127.0.0.1:54321/auth/v1/.well-known/jwks.json";

function setup(tokens = createTestTokens()) {
  let fetches = 0;
  const fetchFake = () => {
    fetches++;
    return Promise.resolve(new Response(JSON.stringify(tokens.jwks), { status: 200 }));
  };
  const verifier = new JwksTokenVerifier(JWKS_URL, ISSUER, fetchFake as typeof fetch);
  return { tokens, verifier, fetches: () => fetches };
}

describe("JwksTokenVerifier", () => {
  it("aceita o token de cliente e devolve o id e o e-mail da conta", async () => {
    const { tokens, verifier } = setup();

    await expect(verifier.verify(tokens.customer())).resolves.toEqual({
      id: tokens.customerId,
      email: "cliente@leguele.test",
    });
  });

  it.each([
    ["expirado", (t: ReturnType<typeof createTestTokens>) => t.expired()],
    ["adulterado", (t: ReturnType<typeof createTestTokens>) => t.tampered()],
    ["assinado com HS256", (t: ReturnType<typeof createTestTokens>) => t.hs256()],
    ["sem formato de JWT", () => "isto-nao-e-um-jwt"],
  ])("recusa o token %s", async (_caso, make) => {
    const { tokens, verifier } = setup();

    await expect(verifier.verify(make(tokens))).rejects.toBeInstanceOf(InvalidTokenError);
  });

  it("recusa o token assinado por outra chave, mesmo com o kid conhecido", async () => {
    const { verifier } = setup();
    const outro = createTestTokens();

    await expect(verifier.verify(outro.customer())).rejects.toBeInstanceOf(InvalidTokenError);
  });

  it("guarda o JWKS em cache entre as verificações", async () => {
    const { tokens, verifier, fetches } = setup();

    await verifier.verify(tokens.customer());
    await verifier.verify(tokens.admin());

    expect(fetches()).toBe(1);
  });

  it("JWKS fora do ar e sem chave em cache: erro de serviço indisponível, não de token inválido", async () => {
    const tokens = createTestTokens();
    const verifier = new JwksTokenVerifier(JWKS_URL, ISSUER, (() =>
      Promise.resolve(new Response("{}", { status: 503 }))) as typeof fetch);

    await expect(verifier.verify(tokens.customer())).rejects.toBeInstanceOf(JwksUnavailableError);
  });

  it.each([
    ["header", "null", '{"sub":"x"}'],
    ["payload", '{"alg":"ES256"}', "null"],
    ["header", "[]", "{}"],
    ["payload", '{"alg":"ES256"}', '"texto"'],
  ])(
    "recusa o token cujo %s não é um objeto JSON, sem erro interno",
    async (_parte, header, payload) => {
      const { verifier } = setup();
      const b64 = (valor: string) => Buffer.from(valor).toString("base64url");

      await expect(
        verifier.verify(`${b64(header)}.${b64(payload)}.assinatura`),
      ).rejects.toBeInstanceOf(InvalidTokenError);
    },
  );

  it.each([
    ["alg diferente do header", { alg: "RS256" }],
    ["kty que não é EC", { kty: "RSA" }],
    ["curva que não é P-256", { crv: "P-384" }],
  ])("recusa o token quando a chave do JWKS tem %s", async (_caso, alteracao) => {
    const tokens = createTestTokens();
    const jwks = { keys: tokens.jwks.keys.map((key) => ({ ...key, ...alteracao })) };
    const verifier = new JwksTokenVerifier(JWKS_URL, ISSUER, (() =>
      Promise.resolve(new Response(JSON.stringify(jwks)))) as typeof fetch);

    await expect(verifier.verify(tokens.customer())).rejects.toBeInstanceOf(InvalidTokenError);
  });

  it.each([
    ["iss de outro projeto", { iss: "https://outro.supabase.co/auth/v1" }],
    ["iss ausente", { iss: undefined }],
    ["aud diferente de authenticated", { aud: "anon" }],
    ["aud ausente", { aud: undefined }],
  ])("recusa o token com %s", async (_caso, claims) => {
    const { tokens, verifier } = setup();

    await expect(verifier.verify(tokens.custom(claims))).rejects.toBeInstanceOf(InvalidTokenError);
  });

  it.each([
    ["sem a claim email", { email: undefined }],
    ["com e-mail vazio", { email: "" }],
    ["com e-mail que não é texto", { email: 42 }],
  ])("recusa o token %s: a conta de e-mail e senha sempre tem e-mail", async (_caso, claims) => {
    const { tokens, verifier } = setup();

    await expect(verifier.verify(tokens.custom(claims))).rejects.toBeInstanceOf(InvalidTokenError);
  });

  it.each([
    ["role service_role (chave de serviço)", { role: "service_role" }],
    ["role anon", { role: "anon" }],
    ["role ausente", { role: undefined }],
    ["sub ausente", { sub: undefined }],
    ["sub que não é texto", { sub: 7 }],
  ])("recusa o token com %s: só conta autenticada entra", async (_caso, claims) => {
    const { tokens, verifier } = setup();

    await expect(verifier.verify(tokens.custom(claims))).rejects.toBeInstanceOf(InvalidTokenError);
  });

  it("recusa o token que só vale no futuro (nbf) e aceita o que já valia", async () => {
    const { tokens, verifier } = setup();
    const agora = Math.floor(Date.now() / 1000);

    await expect(verifier.verify(tokens.custom({ nbf: agora + 600 }))).rejects.toBeInstanceOf(
      InvalidTokenError,
    );
    await expect(verifier.verify(tokens.custom({ nbf: agora - 60 }))).resolves.toMatchObject({
      email: "cliente@leguele.test",
    });
  });

  describe("rotação de chaves do Supabase", () => {
    function comRelogio() {
      const antiga = createTestTokens();
      const nova = createTestTokens();
      let jwks = antiga.jwks;
      let relogio = Date.now();
      let buscas = 0;
      const fetchFake = () => {
        buscas++;
        return Promise.resolve(new Response(JSON.stringify(jwks), { status: 200 }));
      };
      const verifier = new JwksTokenVerifier(
        JWKS_URL,
        ISSUER,
        fetchFake as typeof fetch,
        () => relogio,
      );
      return {
        antiga,
        nova,
        verifier,
        buscas: () => buscas,
        publicarNova: () => (jwks = nova.jwks),
        passar: (ms: number) => (relogio += ms),
      };
    }

    it("kid novo dentro do intervalo de 30 s não busca o JWKS de novo (nada de martelar o Supabase)", async () => {
      const c = comRelogio();
      await c.verifier.verify(c.antiga.customer());
      c.publicarNova();
      c.passar(10_000);

      await expect(c.verifier.verify(c.nova.customer())).rejects.toBeInstanceOf(InvalidTokenError);
      expect(c.buscas()).toBe(1);
    });

    it("kid novo depois de 30 s busca o JWKS de novo e passa a aceitar a chave rotacionada", async () => {
      const c = comRelogio();
      await c.verifier.verify(c.antiga.customer());
      c.publicarNova();
      c.passar(31_000);

      await expect(c.verifier.verify(c.nova.customer())).resolves.toMatchObject({
        email: "cliente@leguele.test",
      });
      expect(c.buscas()).toBe(2);
    });

    it("o cache vence em 10 min: a busca é refeita mesmo com a chave conhecida", async () => {
      const c = comRelogio();
      await c.verifier.verify(c.antiga.customer());
      c.passar(9 * 60_000);
      await c.verifier.verify(c.antiga.customer());
      expect(c.buscas()).toBe(1);

      c.passar(2 * 60_000);
      await c.verifier.verify(c.antiga.customer());

      expect(c.buscas()).toBe(2);
    });
  });

  describe("prazo da busca do JWKS", () => {
    /** Um fetch que só termina se a busca for abortada: imita o Supabase Auth que não responde. */
    const fetchQueNaoResponde = ((_url: unknown, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
      })) as typeof fetch;

    it("JWKS lento: a verificação falha como serviço indisponível, no prazo, e não pendura", async () => {
      const tokens = createTestTokens();
      const verifier = new JwksTokenVerifier(JWKS_URL, ISSUER, fetchQueNaoResponde, Date.now, 50);
      const inicio = Date.now();

      await expect(verifier.verify(tokens.customer())).rejects.toBeInstanceOf(JwksUnavailableError);

      expect(Date.now() - inicio).toBeLessThan(2000);
    });

    it("o prazo padrão é curto (até 5 s)", () => {
      expect(JWKS_TIMEOUT_MS).toBeLessThanOrEqual(5000);
    });

    it("a busca leva um sinal de cancelamento", async () => {
      const tokens = createTestTokens();
      let sinal: AbortSignal | null | undefined;
      const verifier = new JwksTokenVerifier(JWKS_URL, ISSUER, ((
        _url: unknown,
        init?: RequestInit,
      ) => {
        sinal = init?.signal;
        return Promise.resolve(new Response(JSON.stringify(tokens.jwks), { status: 200 }));
      }) as typeof fetch);

      await verifier.verify(tokens.customer());

      expect(sinal).toBeInstanceOf(AbortSignal);
    });
  });

  describe("falha da busca do JWKS: tenta de novo logo, sem martelar o Auth", () => {
    /** O Auth falha nas primeiras buscas (prazo, rede ou 5xx) e depois volta. */
    function comAuthQueVolta(falha: "prazo" | "rede" | "5xx") {
      const tokens = createTestTokens();
      let relogio = Date.now();
      let buscas = 0;
      let no_ar = false;
      const fetchFake = (() => {
        buscas++;
        if (no_ar)
          return Promise.resolve(new Response(JSON.stringify(tokens.jwks), { status: 200 }));
        if (falha === "5xx") return Promise.resolve(new Response("{}", { status: 503 }));
        if (falha === "rede") return Promise.reject(new TypeError("fetch failed"));
        return Promise.reject(
          new DOMException("The operation was aborted due to timeout", "TimeoutError"),
        );
      }) as typeof fetch;
      const verifier = new JwksTokenVerifier(JWKS_URL, ISSUER, fetchFake, () => relogio);
      return {
        tokens,
        verifier,
        buscas: () => buscas,
        voltar: () => (no_ar = true),
        passar: (ms: number) => (relogio += ms),
      };
    }

    it.each(["prazo", "rede", "5xx"] as const)(
      "falha por %s com o cache vazio: depois do intervalo curto a busca é refeita e as rotas voltam, sem esperar 30 s",
      async (falha) => {
        const c = comAuthQueVolta(falha);
        await expect(c.verifier.verify(c.tokens.customer())).rejects.toBeInstanceOf(
          JwksUnavailableError,
        );
        c.voltar();
        c.passar(JWKS_FAILURE_RETRY_MS + 1);

        await expect(c.verifier.verify(c.tokens.customer())).resolves.toMatchObject({
          email: "cliente@leguele.test",
        });
        expect(c.buscas()).toBe(2);
      },
    );

    it.each(["prazo", "rede", "5xx"] as const)(
      "dentro do intervalo curto depois da falha por %s não busca de novo (nada de martelar o Auth que já está mal)",
      async (falha) => {
        const c = comAuthQueVolta(falha);
        await expect(c.verifier.verify(c.tokens.customer())).rejects.toBeInstanceOf(
          JwksUnavailableError,
        );
        c.voltar();
        c.passar(JWKS_FAILURE_RETRY_MS - 1);

        await expect(c.verifier.verify(c.tokens.customer())).rejects.toBeInstanceOf(
          JwksUnavailableError,
        );
        expect(c.buscas()).toBe(1);
      },
    );

    it("o intervalo da falha é curto (2 a 5 s)", () => {
      expect(JWKS_FAILURE_RETRY_MS).toBeGreaterThanOrEqual(2000);
      expect(JWKS_FAILURE_RETRY_MS).toBeLessThanOrEqual(5000);
    });

    it("com o cache vencido e a busca falhando, a chave conhecida continua valendo", async () => {
      const tokens = createTestTokens();
      let relogio = Date.now();
      let no_ar = true;
      const fetchFake = (() =>
        no_ar
          ? Promise.resolve(new Response(JSON.stringify(tokens.jwks), { status: 200 }))
          : Promise.reject(new TypeError("fetch failed"))) as typeof fetch;
      const verifier = new JwksTokenVerifier(JWKS_URL, ISSUER, fetchFake, () => relogio);
      await verifier.verify(tokens.customer());
      no_ar = false;
      relogio += 11 * 60_000;

      await expect(verifier.verify(tokens.customer())).resolves.toMatchObject({
        email: "cliente@leguele.test",
      });
    });
  });

  describe("serviço indisponível x token inválido", () => {
    it.each(["prazo", "rede", "5xx"] as const)(
      "falha por %s com o cache vazio: JwksUnavailableError, que não é InvalidTokenError",
      async (falha) => {
        const tokens = createTestTokens();
        const fetchFake = (() => {
          if (falha === "5xx") return Promise.resolve(new Response("{}", { status: 503 }));
          if (falha === "rede") return Promise.reject(new TypeError("fetch failed"));
          return Promise.reject(new DOMException("timeout", "TimeoutError"));
        }) as typeof fetch;
        const verifier = new JwksTokenVerifier(JWKS_URL, ISSUER, fetchFake);

        const erro = await verifier.verify(tokens.customer()).catch((e: unknown) => e);

        expect(erro).toBeInstanceOf(JwksUnavailableError);
        expect(erro).not.toBeInstanceOf(InvalidTokenError);
      },
    );

    it("chave desconhecida com cache válido e a nova busca falhando segue 401 (InvalidTokenError)", async () => {
      const antiga = createTestTokens();
      const outra = createTestTokens();
      let relogio = Date.now();
      let no_ar = true;
      const fetchFake = (() =>
        no_ar
          ? Promise.resolve(new Response(JSON.stringify(antiga.jwks), { status: 200 }))
          : Promise.reject(new TypeError("fetch failed"))) as typeof fetch;
      const verifier = new JwksTokenVerifier(JWKS_URL, ISSUER, fetchFake, () => relogio);
      await verifier.verify(antiga.customer());
      no_ar = false;
      relogio += 31_000;

      await expect(verifier.verify(outra.customer())).rejects.toBeInstanceOf(InvalidTokenError);
    });

    it("JWKS que responde sem nenhuma chave é token inválido, não indisponibilidade", async () => {
      const tokens = createTestTokens();
      const verifier = new JwksTokenVerifier(JWKS_URL, ISSUER, (() =>
        Promise.resolve(new Response('{"keys":[]}', { status: 200 }))) as typeof fetch);

      await expect(verifier.verify(tokens.customer())).rejects.toBeInstanceOf(InvalidTokenError);
    });

    it("o Auth volta sem nenhuma chave depois de uma falha: passa a ser token inválido, não indisponibilidade", async () => {
      const tokens = createTestTokens();
      let relogio = Date.now();
      let respostas = 0;
      const fetchFake = (() =>
        respostas++ === 0
          ? Promise.reject(new TypeError("fetch failed"))
          : Promise.resolve(new Response('{"keys":[]}', { status: 200 }))) as typeof fetch;
      const verifier = new JwksTokenVerifier(JWKS_URL, ISSUER, fetchFake, () => relogio);
      await expect(verifier.verify(tokens.customer())).rejects.toBeInstanceOf(JwksUnavailableError);
      relogio += JWKS_FAILURE_RETRY_MS + 1;

      await expect(verifier.verify(tokens.customer())).rejects.toBeInstanceOf(InvalidTokenError);
    });

    it("token malformado continua 401 com o JWKS fora do ar (nem chega a buscar a chave)", async () => {
      let buscas = 0;
      const verifier = new JwksTokenVerifier(JWKS_URL, ISSUER, (() => {
        buscas++;
        return Promise.reject(new TypeError("fetch failed"));
      }) as typeof fetch);

      await expect(verifier.verify("isto.nao.e-jwt")).rejects.toBeInstanceOf(InvalidTokenError);
      expect(buscas).toBe(0);
    });
  });
});
