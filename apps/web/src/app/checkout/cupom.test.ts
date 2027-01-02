import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken } = vi.hoisted(() => ({ lerToken: vi.fn() }));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken }));
vi.mock("@/lib/auth/config", () => ({ urlDaApi: () => "http://api.test" }));

import { aplicarCupomAction } from "./cupom";

const previa = { cupom: "LEGUELE10", subtotalCentavos: 10000, descontoCentavos: 1000 };
const responder = (status: number, corpo?: unknown) =>
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({ status, ok: status < 400, json: async () => corpo }),
  );

beforeEach(() => lerToken.mockResolvedValue("tok"));
afterEach(() => vi.unstubAllGlobals());

describe("aplicarCupomAction", () => {
  it("POST /me/cupom só com o código normalizado e o token", async () => {
    responder(200, previa);

    expect(await aplicarCupomAction(" leguele10 ")).toEqual({ tipo: "ok", previa });
    const [url, opcoes] = vi.mocked(fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://api.test/me/cupom");
    expect(opcoes.method).toBe("POST");
    expect(opcoes.body).toBe('{"codigo":"LEGUELE10"}');
    expect(opcoes.headers).toMatchObject({ Authorization: "Bearer tok" });
  });

  it("409 COUPON_REJECTED vira a mensagem da API", async () => {
    responder(409, { code: "COUPON_REJECTED", message: "Cupom expirado.", motivo: "expirado" });
    expect(await aplicarCupomAction("X10")).toEqual({
      tipo: "recusado",
      mensagem: "Cupom expirado.",
    });
  });

  it.each([
    [401, "sem-sessao"],
    [429, "limite"],
    [422, "erro"],
    [500, "erro"],
  ])("status %i vira %s", async (status, tipo) => {
    responder(status);
    expect(await aplicarCupomAction("X10")).toEqual({ tipo });
  });

  it("sem sessão, código vazio ou rede caída não lançam", async () => {
    responder(200, previa);
    expect(await aplicarCupomAction("   ")).toEqual({ tipo: "erro" });
    lerToken.mockResolvedValue(undefined);
    expect(await aplicarCupomAction("X10")).toEqual({ tipo: "sem-sessao" });
    expect(fetch).not.toHaveBeenCalled();

    lerToken.mockResolvedValue("tok");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("rede")));
    expect(await aplicarCupomAction("X10")).toEqual({ tipo: "erro" });
  });
});
