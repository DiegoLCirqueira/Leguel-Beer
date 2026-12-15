import { afterEach, describe, expect, it, vi } from "vitest";
import { listarPedidos } from "./listar";

vi.mock("@/lib/auth/config", () => ({ urlDaApi: () => "http://api.test" }));

const pedido = (n: number) => ({
  id: `id-${n}`,
  numero: `#LB00000${n}`,
  status: "pago",
  criadoEm: "2026-12-15T19:31:00.000Z",
  quantidadeDeItens: 1,
  cervejas: ["Maré Alta"],
  totalCentavos: 3200,
});

const responder = (status: number, corpo?: unknown) =>
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({ status, ok: status < 400, json: async () => corpo }),
  );

afterEach(() => vi.unstubAllGlobals());

describe("listarPedidos", () => {
  it("lê a primeira página com o token, sem filtro nem cursor", async () => {
    responder(200, { pedidos: [pedido(1)], proximoCursor: "c1" });

    const resultado = await listarPedidos("token-1", {});

    expect(resultado).toMatchObject({ tipo: "ok", proximoCursor: "c1" });
    expect(fetch).toHaveBeenCalledWith(
      "http://api.test/me/pedidos",
      expect.objectContaining({ headers: { Authorization: "Bearer token-1" } }),
    );
  });

  it("leva o status e o cursor na consulta, codificados", async () => {
    responder(200, { pedidos: [], proximoCursor: null });

    await listarPedidos("t", { status: "em-preparo", cursor: "a b/c" });

    expect(fetch).toHaveBeenCalledWith(
      "http://api.test/me/pedidos?status=em-preparo&cursor=a%20b%2Fc",
      expect.anything(),
    );
  });

  it.each([
    [401, "sem-sessao"],
    [400, "erro"],
    [500, "erro"],
  ])("status %i vira %s", async (status, tipo) => {
    responder(status);

    expect(await listarPedidos("t", {})).toEqual({ tipo });
  });

  it("resposta fora do formato e falha de rede viram erro, sem lançar", async () => {
    responder(200, { pedidos: "x" });
    expect(await listarPedidos("t", {})).toEqual({ tipo: "erro" });

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("rede")));
    expect(await listarPedidos("t", {})).toEqual({ tipo: "erro" });
  });
});
