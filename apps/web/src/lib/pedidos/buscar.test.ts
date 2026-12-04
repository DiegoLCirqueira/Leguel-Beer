import { afterEach, describe, expect, it, vi } from "vitest";
import { buscarPedido } from "./buscar";

vi.mock("@/lib/auth/config", () => ({ urlDaApi: () => "http://api.test" }));

const pedido = {
  id: "p1",
  numero: "#LB482731",
  status: "pago",
  criadoEm: "2026-12-04T10:00:00.000Z",
  validoAte: "2026-12-04T10:30:00.000Z",
  pagamento: { tipo: "pix" },
  itens: [{ cervejaId: "a", nome: "Maré Alta", precoCentavos: 3200, quantidade: 2 }],
  subtotalCentavos: 6400,
  freteCentavos: 0,
  totalCentavos: 6400,
  historico: [],
};

const responder = (status: number, corpo?: unknown) =>
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({ status, ok: status < 400, json: async () => corpo }),
  );

afterEach(() => vi.unstubAllGlobals());

describe("buscarPedido", () => {
  it("lê o pedido do cliente com o token", async () => {
    responder(200, pedido);

    const resultado = await buscarPedido("token-1", "p1");

    expect(resultado).toMatchObject({ tipo: "ok", pedido: { numero: "#LB482731" } });
    expect(fetch).toHaveBeenCalledWith(
      "http://api.test/me/pedidos/p1",
      expect.objectContaining({ headers: { Authorization: "Bearer token-1" } }),
    );
  });

  it.each([
    [401, "sem-sessao"],
    [404, "nao-encontrado"],
    [500, "erro"],
  ])("status %i vira %s", async (status, tipo) => {
    responder(status);

    expect(await buscarPedido("t", "p1")).toEqual({ tipo });
  });

  it("corpo fora do contrato ou rede caída viram erro, sem lançar", async () => {
    responder(200, { lixo: true });
    expect(await buscarPedido("t", "p1")).toEqual({ tipo: "erro" });

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("rede")));
    expect(await buscarPedido("t", "p1")).toEqual({ tipo: "erro" });
  });

  it("id fora do formato seguro não chega à API", async () => {
    responder(200, pedido);

    expect(await buscarPedido("t", "../admin")).toEqual({ tipo: "nao-encontrado" });
    expect(fetch).not.toHaveBeenCalled();
  });
});
