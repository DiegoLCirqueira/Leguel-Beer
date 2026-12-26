import type { PedidoDaFilaDoAdmin } from "@leguele/shared";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken, listar, empurrar, carregarMais } = vi.hoisted(() => ({
  lerToken: vi.fn(),
  listar: vi.fn(),
  empurrar: vi.fn(),
  carregarMais: vi.fn(),
}));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken }));
vi.mock("@/lib/admin/pedidos", () => ({ listarFilaDoAdmin: listar }));
vi.mock("./actions", () => ({ carregarMaisFilaAction: carregarMais }));
vi.mock("next/navigation", () => ({
  redirect: (d: string) => {
    throw new Error(`REDIRECT:${d}`);
  },
  useRouter: () => ({ push: empurrar, refresh: vi.fn() }),
}));

import PedidosDoAdmin from "./page";

const linha = (n: number, extra: Partial<PedidoDaFilaDoAdmin> = {}): PedidoDaFilaDoAdmin => ({
  id: `id-${n}`,
  numero: `#LB00129${n}`,
  status: "pago",
  criadoEm: "2026-11-09T22:14:00.000Z",
  totalCentavos: 8970,
  bairro: "Ponta Verde",
  ...extra,
});
const abrir = async (busca: { status?: string } = {}) =>
  render(await PedidosDoAdmin({ searchParams: Promise.resolve(busca) }));

describe("/admin/pedidos", () => {
  beforeEach(() => {
    lerToken.mockResolvedValue("tok");
    listar.mockResolvedValue({
      tipo: "ok",
      pedidos: [linha(2, { bairro: null, status: "em-preparo" }), linha(1)],
      proximoCursor: null,
    });
    carregarMais.mockReset();
    empurrar.mockReset();
  });

  it("sem sessão leva a entrar e volta aos pedidos", async () => {
    lerToken.mockResolvedValue(undefined);
    await expect(abrir()).rejects.toThrow("REDIRECT:/entrar?retorno=%2Fadmin%2Fpedidos");
  });

  it("mostra número, data, status, total e bairro (retirada sem bairro), cada um levando ao detalhe", async () => {
    await abrir();

    expect(screen.getByRole("heading", { level: 1, name: "Pedidos" })).toBeInTheDocument();
    const links = screen.getAllByRole("link", { name: /#LB/ });
    expect(links[0]).toHaveAttribute("href", "/admin/pedidos/id-2");
    expect(links[0]).toHaveTextContent("#LB001292");
    expect(links[0]).toHaveTextContent("R$ 89,70");
    expect(links[0]).toHaveTextContent("Em preparo");
    expect(links[0]).toHaveTextContent("Retirada");
    expect(links[1]).toHaveTextContent("Ponta Verde");
  });

  it("o filtro de status tem Todos e os 6 status e filtra pela URL; o status inválido da URL é ignorado", async () => {
    await abrir();
    const filtro = screen.getByLabelText("Filtrar por status");
    expect(within(filtro).getAllByRole("option")).toHaveLength(7);
    await userEvent.selectOptions(filtro, "pago");
    expect(empurrar).toHaveBeenCalledWith("/admin/pedidos?status=pago");

    await abrir({ status: "qualquer" });
    expect(listar).toHaveBeenLastCalledWith("tok", {});
    await abrir({ status: "entregue" });
    expect(listar).toHaveBeenLastCalledWith("tok", { status: "entregue" });
  });

  it("tem o botão Atualizar, que recarrega a lista", async () => {
    await abrir();

    expect(screen.getByRole("link", { name: "Atualizar" })).toHaveAttribute(
      "href",
      "/admin/pedidos",
    );
  });

  it("vazio com filtro e erro mostram os avisos", async () => {
    listar.mockResolvedValue({ tipo: "ok", pedidos: [], proximoCursor: null });
    const { unmount } = await abrir({ status: "cancelado" });
    expect(screen.getByText("Nenhum pedido com este status.")).toBeInTheDocument();
    expect(screen.getByText("Escolha outro filtro para ver os demais.")).toBeInTheDocument();
    unmount();
    listar.mockResolvedValue({ tipo: "erro" });
    await abrir();
    expect(screen.getByText("Não foi possível carregar os pedidos.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tentar de novo" })).toHaveAttribute(
      "data-tentar-de-novo",
    );
    // O aviso é só o texto: o link de retry fica fora do role=alert.
    const alertaDaFalha = screen.getByRole("alert");
    expect(alertaDaFalha).toHaveTextContent("Não foi possível carregar");
    expect(alertaDaFalha.querySelector("a")).toBeNull();
  });

  it("Carregar mais acrescenta a próxima página sem repetir e some na última", async () => {
    listar.mockResolvedValue({ tipo: "ok", pedidos: [linha(2), linha(1)], proximoCursor: "c1" });
    carregarMais.mockResolvedValue({
      tipo: "ok",
      pedidos: [linha(1), linha(3)],
      proximoCursor: null,
    });
    await abrir();

    await userEvent.click(screen.getByRole("button", { name: "Carregar mais" }));

    expect(carregarMais).toHaveBeenCalledWith({ cursor: "c1" });
    expect(await screen.findAllByRole("link", { name: /#LB/ })).toHaveLength(3);
    expect(screen.queryByRole("button", { name: "Carregar mais" })).not.toBeInTheDocument();
  });

  it("erro ao carregar mais avisa e mantém o botão", async () => {
    listar.mockResolvedValue({ tipo: "ok", pedidos: [linha(1)], proximoCursor: "c1" });
    carregarMais.mockResolvedValue({ tipo: "erro" });
    await abrir();

    await userEvent.click(screen.getByRole("button", { name: "Carregar mais" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível carregar mais pedidos.",
    );
    expect(screen.getByRole("button", { name: "Carregar mais" })).toBeEnabled();
  });

  it("dois toques em Carregar mais no mesmo tick pedem a página uma vez só", async () => {
    listar.mockResolvedValue({ tipo: "ok", pedidos: [linha(1)], proximoCursor: "c1" });
    let liberar: (v: unknown) => void = () => {};
    carregarMais.mockReturnValue(new Promise((r) => (liberar = r)));
    await abrir();

    const botao = screen.getByRole("button", { name: "Carregar mais" });
    act(() => {
      fireEvent.click(botao);
      fireEvent.click(botao);
    });

    expect(carregarMais).toHaveBeenCalledTimes(1);
    liberar({ tipo: "ok", pedidos: [], proximoCursor: null });
  });
});
