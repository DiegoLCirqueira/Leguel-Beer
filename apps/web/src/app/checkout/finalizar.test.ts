import { beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken, criar } = vi.hoisted(() => ({ lerToken: vi.fn(), criar: vi.fn() }));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken }));
vi.mock("@/lib/pedidos/criar-e-confirmar", () => ({ criarEConfirmarPedido: criar }));

const { finalizarPedidoAction } = await import("./finalizar");

const pedido = {
  chave: "chave-de-idempotencia-123",
  modo: "retirada" as const,
  pagamento: { tipo: "pix" as const },
  totalVistoCentavos: 6400,
};

describe("finalizarPedidoAction", () => {
  beforeEach(() => {
    lerToken.mockResolvedValue("token-1");
    criar.mockResolvedValue({ tipo: "ok", pedidoId: "p1" });
  });

  it("sem sessão não chama a API", async () => {
    lerToken.mockResolvedValue(undefined);

    expect(await finalizarPedidoAction(pedido)).toEqual({ tipo: "sem-sessao" });
    expect(criar).not.toHaveBeenCalled();
  });

  it("passa o token da sessão e só os campos do contrato (dado extra é descartado)", async () => {
    const resultado = await finalizarPedidoAction({
      ...pedido,
      numeroDoCartao: "4111111111111111",
    } as typeof pedido);

    expect(resultado).toEqual({ tipo: "ok", pedidoId: "p1" });
    expect(criar).toHaveBeenCalledWith({ token: "token-1", ...pedido });
  });

  it("corpo fora do formato vira erro, sem chamar a API", async () => {
    expect(await finalizarPedidoAction({ ...pedido, totalVistoCentavos: -1 })).toEqual({
      tipo: "erro",
    });
    expect(await finalizarPedidoAction({ ...pedido, chave: "curta" })).toEqual({ tipo: "erro" });
    expect(criar).not.toHaveBeenCalled();
  });
});

describe("finalizarPedidoAction com cupom", () => {
  it("leva o código normalizado, nunca o valor do desconto", async () => {
    lerToken.mockResolvedValue("token-1");
    criar.mockResolvedValue({ tipo: "ok", pedidoId: "p1" });

    await finalizarPedidoAction({
      ...pedido,
      cupom: " leguele10 ",
      descontoCentavos: 999,
    } as Parameters<typeof finalizarPedidoAction>[0]);

    expect(criar).toHaveBeenLastCalledWith({ token: "token-1", ...pedido, cupom: "LEGUELE10" });
  });
});
