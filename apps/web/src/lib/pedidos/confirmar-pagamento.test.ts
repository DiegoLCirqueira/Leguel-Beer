import { afterEach, describe, expect, it, vi } from "vitest";
import { confirmarPagamento } from "./confirmar-pagamento";

vi.mock("@/lib/auth/config", () => ({ urlDaApi: () => "http://api.test" }));

const ID = "0f8fad5b-d9cb-469f-a165-70867728950e";
const responder = (status: number, corpo?: unknown) =>
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({ status, ok: status < 400, json: async () => corpo }),
  );
afterEach(() => vi.unstubAllGlobals());

describe("confirmarPagamento", () => {
  it("faz POST na rota do cliente, com o token, e devolve ok", async () => {
    responder(200, {});

    expect(await confirmarPagamento("tok", ID)).toEqual({ tipo: "ok" });
    expect(fetch).toHaveBeenCalledWith(
      `http://api.test/me/pedidos/${ID}/confirmar-pagamento`,
      expect.objectContaining({ method: "POST", headers: { Authorization: "Bearer tok" } }),
    );
  });

  it.each([
    [401, { tipo: "sem-sessao" }],
    [404, { tipo: "nao-encontrado" }],
    [409, { tipo: "recusado" }],
    [500, { tipo: "erro" }],
  ])("status %i vira %j", async (status, esperado) => {
    responder(status, {});

    expect(await confirmarPagamento("tok", ID)).toEqual(esperado);
  });

  it("id que não é UUID nem chama a API; falha de rede vira erro", async () => {
    responder(200);
    expect(await confirmarPagamento("tok", "../x")).toEqual({ tipo: "nao-encontrado" });
    expect(fetch).not.toHaveBeenCalled();

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("rede")));
    expect(await confirmarPagamento("tok", ID)).toEqual({ tipo: "erro" });
  });
});
