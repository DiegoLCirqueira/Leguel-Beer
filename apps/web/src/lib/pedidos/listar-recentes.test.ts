import { afterEach, describe, expect, it, vi } from "vitest";
import { listarPedidosRecentes } from "./listar-recentes";

vi.mock("@/lib/auth/config", () => ({ urlDaApi: () => "http://api.test" }));

const pedido = (n: number) => ({
  id: `id-${n}`,
  numero: `#LB00000${n}`,
  status: "em-preparo",
  criadoEm: "2026-12-15T19:31:00.000Z",
  quantidadeDeItens: 2,
  cervejas: ["Maré Alta"],
  totalCentavos: 9660,
});

const responder = (status: number, corpo?: unknown) =>
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({ status, ok: status < 400, json: async () => corpo }),
  );

afterEach(() => vi.unstubAllGlobals());

describe("listarPedidosRecentes", () => {
  it("pede só os 3 mais recentes, com o token", async () => {
    responder(200, { pedidos: [pedido(3), pedido(2), pedido(1)], proximoCursor: "x" });

    const resultado = await listarPedidosRecentes("token-1");

    expect(resultado).toMatchObject({ tipo: "ok" });
    expect(resultado.tipo === "ok" && resultado.pedidos).toHaveLength(3);
    expect(fetch).toHaveBeenCalledWith(
      "http://api.test/me/pedidos?limite=3",
      expect.objectContaining({ headers: { Authorization: "Bearer token-1" } }),
    );
  });

  it("sem pedidos devolve a lista vazia", async () => {
    responder(200, { pedidos: [], proximoCursor: null });

    expect(await listarPedidosRecentes("t")).toEqual({ tipo: "ok", pedidos: [] });
  });

  it.each([
    [401, "sem-sessao"],
    [500, "erro"],
  ])("status %i vira %s", async (status, tipo) => {
    responder(status);

    expect(await listarPedidosRecentes("t")).toEqual({ tipo });
  });

  it("falha de rede vira erro, sem lançar", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("rede")));

    expect(await listarPedidosRecentes("t")).toEqual({ tipo: "erro" });
  });
});
