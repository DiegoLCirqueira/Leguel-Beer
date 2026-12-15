import { afterEach, describe, expect, it, vi } from "vitest";
import { buscarResumoDoAdmin } from "./buscar-resumo";

vi.mock("@/lib/auth/config", () => ({ urlDaApi: () => "http://api.test" }));

const resumo = {
  cervejasComEstoqueBaixo: 3,
  pedidosPagosAguardandoPreparo: 5,
  pedidosDeHoje: 24,
  faturamentoHoje: 128490,
};
const responder = (status: number, corpo?: unknown) =>
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({ status, ok: status < 400, json: async () => corpo }),
  );
afterEach(() => vi.unstubAllGlobals());

describe("buscarResumoDoAdmin", () => {
  it("lê GET /admin/resumo com o token", async () => {
    responder(200, resumo);

    expect(await buscarResumoDoAdmin("tok")).toEqual({ tipo: "ok", resumo });
    expect(fetch).toHaveBeenCalledWith(
      "http://api.test/admin/resumo",
      expect.objectContaining({ headers: { Authorization: "Bearer tok" } }),
    );
  });

  it.each([
    [401, "sem-sessao"],
    [403, "erro"],
    [500, "erro"],
  ])("status %i vira %s", async (status, tipo) => {
    responder(status);

    expect(await buscarResumoDoAdmin("tok")).toEqual({ tipo });
  });

  it("formato inesperado e falha de rede viram erro, sem lançar", async () => {
    responder(200, { pedidosDeHoje: "x" });
    expect(await buscarResumoDoAdmin("tok")).toEqual({ tipo: "erro" });

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("rede")));
    expect(await buscarResumoDoAdmin("tok")).toEqual({ tipo: "erro" });
  });
});
