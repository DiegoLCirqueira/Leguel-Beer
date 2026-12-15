import { beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken, avancar, cancelar, listar } = vi.hoisted(() => ({
  lerToken: vi.fn(),
  avancar: vi.fn(),
  cancelar: vi.fn(),
  listar: vi.fn(),
}));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken }));
vi.mock("@/lib/admin/pedidos", async (original) => ({
  ...(await original<typeof import("@/lib/admin/pedidos")>()),
  avancarPedidoDoAdmin: avancar,
  cancelarPedidoDoAdmin: cancelar,
  listarFilaDoAdmin: listar,
}));

import { avancarPedidoAction, cancelarPedidoAction, carregarMaisFilaAction } from "./actions";

const ID = "0f8fad5b-d9cb-469f-a165-70867728950e";

describe("actions de pedidos do admin", () => {
  beforeEach(() => {
    lerToken.mockResolvedValue("tok");
    avancar.mockReset();
    cancelar.mockReset();
    listar.mockReset();
  });

  it("sem sessão nenhuma ação chama a API", async () => {
    lerToken.mockResolvedValue(undefined);
    expect(await avancarPedidoAction(ID, "iniciar-preparo")).toEqual({ tipo: "sem-sessao" });
    expect(await cancelarPedidoAction(ID, "x")).toEqual({ tipo: "sem-sessao" });
    expect(await carregarMaisFilaAction({ cursor: "c" })).toEqual({ tipo: "sem-sessao" });
    expect(avancar).not.toHaveBeenCalled();
  });

  it("ação desconhecida é recusada sem chamar a API", async () => {
    expect(await avancarPedidoAction(ID, "apagar-tudo")).toEqual({ tipo: "erro" });
    expect(avancar).not.toHaveBeenCalled();
  });

  it("ação conhecida segue para a API", async () => {
    avancar.mockResolvedValue({ tipo: "ok" });
    await avancarPedidoAction(ID, "saiu-para-entrega");
    expect(avancar).toHaveBeenCalledWith("tok", ID, "saiu-para-entrega");
  });

  it("motivo vazio ou acima de 120 é recusado; o válido vai aparado", async () => {
    expect(await cancelarPedidoAction(ID, "   ")).toEqual({ tipo: "erro" });
    expect(await cancelarPedidoAction(ID, "a".repeat(121))).toEqual({ tipo: "erro" });
    expect(cancelar).not.toHaveBeenCalled();
    cancelar.mockResolvedValue({ tipo: "ok" });
    await cancelarPedidoAction(ID, "  Desistiu  ");
    expect(cancelar).toHaveBeenCalledWith("tok", ID, "Desistiu");
  });

  it("carregar mais ignora status inválido e repassa o cursor", async () => {
    listar.mockResolvedValue({ tipo: "ok", pedidos: [], proximoCursor: null });
    await carregarMaisFilaAction({ status: "xyz", cursor: "c1" });
    expect(listar).toHaveBeenLastCalledWith("tok", { cursor: "c1" });
    await carregarMaisFilaAction({ status: "pago", cursor: "c2" });
    expect(listar).toHaveBeenLastCalledWith("tok", { status: "pago", cursor: "c2" });
  });
});
