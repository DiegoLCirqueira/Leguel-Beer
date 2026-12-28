import { afterEach, describe, expect, it, vi } from "vitest";
import { buscarNumerosDoAdmin } from "./buscar-numeros";

const numeros = {
  dias: 30,
  totalDePedidos: 1,
  porStatus: [{ status: "pago", quantidade: 1 }],
  maisPedidas: [{ cervejaId: "c1", nome: "Maré Alta", unidades: 9 }],
};
const responder = (status: number, corpo: unknown = {}) => {
  const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify(corpo), { status }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
};

afterEach(() => vi.unstubAllGlobals());

describe("buscarNumerosDoAdmin (LB-78)", () => {
  it("pede o período com o token, sem cache e com prazo, e devolve o contrato", async () => {
    const fetch = responder(200, numeros);

    await expect(buscarNumerosDoAdmin("t1", 30)).resolves.toEqual({ tipo: "ok", numeros });

    expect(fetch).toHaveBeenCalledWith("http://localhost:3333/admin/numeros?dias=30", {
      cache: "no-store",
      signal: expect.any(AbortSignal),
      headers: { Authorization: "Bearer t1" },
    });
  });

  it("401 é sem sessão", async () => {
    responder(401);

    await expect(buscarNumerosDoAdmin("t1", 7)).resolves.toEqual({ tipo: "sem-sessao" });
  });

  it.each([
    ["403", 403, numeros],
    ["500", 500, {}],
    ["corpo fora do contrato", 200, { dias: 7 }],
  ])("%s é erro", async (_nome, status, corpo) => {
    responder(status, corpo);

    await expect(buscarNumerosDoAdmin("t1", 7)).resolves.toEqual({ tipo: "erro" });
  });

  it("API fora do ar é erro, sem lançar", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("rede")));

    await expect(buscarNumerosDoAdmin("t1", 7)).resolves.toEqual({ tipo: "erro" });
  });
});
