import type { PedidoDaLista } from "@leguele/shared";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken, listar, redirecionar, empurrar, carregarMais } = vi.hoisted(() => ({
  lerToken: vi.fn(),
  listar: vi.fn(),
  redirecionar: vi.fn((destino: string) => {
    throw new Error(`REDIRECT:${destino}`);
  }),
  empurrar: vi.fn(),
  carregarMais: vi.fn(),
}));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken }));
vi.mock("@/lib/pedidos/listar", () => ({ listarPedidos: listar }));
vi.mock("next/navigation", () => ({
  redirect: redirecionar,
  useRouter: () => ({ push: empurrar }),
}));
vi.mock("./actions", () => ({ carregarMaisPedidosAction: carregarMais }));

import MeusPedidos from "./page";

const pedido = (n: number, status: PedidoDaLista["status"] = "pago"): PedidoDaLista => ({
  id: `id-${n}`,
  numero: `#LB00129${n}`,
  status,
  criadoEm: "2026-11-09T22:14:00.000Z",
  quantidadeDeItens: 2,
  cervejas: ["Maré Alta", "Umbu Gose"],
  totalCentavos: 8970,
});

const abrir = async (busca: { status?: string } = {}) =>
  render(await MeusPedidos({ searchParams: Promise.resolve(busca) }));

describe("/conta/pedidos", () => {
  beforeEach(() => {
    lerToken.mockResolvedValue("token-1");
    listar.mockResolvedValue({
      tipo: "ok",
      pedidos: [pedido(2, "em-preparo"), pedido(1)],
      proximoCursor: null,
    });
    carregarMais.mockReset();
    empurrar.mockReset();
  });

  it("sem sessão vai a entrar e volta para os pedidos", async () => {
    lerToken.mockResolvedValue(undefined);

    await expect(abrir()).rejects.toThrow("REDIRECT:/entrar?retorno=%2Fconta%2Fpedidos");
  });

  it("mostra o título, o texto de apoio e os pedidos com número, data, total, selo e seta para o detalhe", async () => {
    await abrir();

    expect(screen.getByRole("heading", { level: 1, name: "Meus pedidos" })).toBeInTheDocument();
    expect(
      screen.getByText("Acompanhe o histórico e o status dos seus pedidos."),
    ).toBeInTheDocument();
    const linhas = screen.getAllByRole("link", { name: /#LB/ });
    expect(linhas).toHaveLength(2);
    expect(linhas[0]).toHaveAttribute("href", "/conta/pedidos/id-2");
    expect(linhas[0]).toHaveTextContent("#LB001292");
    expect(linhas[0]).toHaveTextContent("09/11, 19:14");
    expect(linhas[0]).toHaveTextContent("R$ 89,70");
    expect(linhas[0]).toHaveTextContent("Em preparo");
    expect(linhas[0]).not.toHaveTextContent("Maré Alta");
    expect(linhas[0]).not.toHaveTextContent("2 itens");
  });

  it("o filtro 'Filtrar por status' tem 'Todos os pedidos' e os 6 status, e escolher um filtra pela URL", async () => {
    await abrir();

    const filtro = screen.getByLabelText("Filtrar por status");
    const opcoes = within(filtro)
      .getAllByRole("option")
      .map((o) => o.textContent);
    expect(opcoes).toEqual([
      "Todos os pedidos",
      "Aguardando pagamento",
      "Pago",
      "Em preparo",
      "Saiu para entrega",
      "Entregue",
      "Cancelado",
    ]);
    await userEvent.selectOptions(filtro, "em-preparo");
    expect(empurrar).toHaveBeenCalledWith("/conta/pedidos?status=em-preparo");
    await userEvent.selectOptions(filtro, "");
    expect(empurrar).toHaveBeenLastCalledWith("/conta/pedidos");
  });

  it("a página lê o status da URL e o repassa à API (status inválido é ignorado)", async () => {
    await abrir({ status: "entregue" });
    expect(listar).toHaveBeenLastCalledWith("token-1", { status: "entregue" });
    expect(screen.getByLabelText("Filtrar por status")).toHaveValue("entregue");

    await abrir({ status: "qualquer" });
    expect(listar).toHaveBeenLastCalledWith("token-1", {});
  });

  it("filtro sem resultado mostra 'Nenhum pedido com este status.'", async () => {
    listar.mockResolvedValue({ tipo: "ok", pedidos: [], proximoCursor: null });
    await abrir({ status: "cancelado" });

    expect(screen.getByText("Nenhum pedido com este status.")).toBeInTheDocument();
    expect(screen.queryByText("Você ainda não fez pedidos")).not.toBeInTheDocument();
  });

  it("sem nenhum pedido mostra o cartão vazio com 'Ir ao catálogo'", async () => {
    listar.mockResolvedValue({ tipo: "ok", pedidos: [], proximoCursor: null });
    await abrir();

    expect(screen.getByText("Você ainda não fez pedidos")).toBeInTheDocument();
    expect(
      screen.getByText("Que tal escolher suas cervejas favoritas e fazer o seu primeiro pedido?"),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ir ao catálogo/ })).toHaveAttribute(
      "href",
      "/catalogo",
    );
  });

  it("erro ao carregar mostra o aviso e 'Tentar de novo'", async () => {
    listar.mockResolvedValue({ tipo: "erro" });
    await abrir();

    expect(screen.getByText("Não foi possível carregar seus pedidos.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tentar de novo" })).toHaveAttribute(
      "href",
      "/conta/pedidos",
    );
    expect(screen.getByRole("alert").querySelector("a")).toBeNull();
  });

  it("com próxima página, 'Carregar mais' acrescenta os pedidos no fim e some na última página", async () => {
    listar.mockResolvedValue({ tipo: "ok", pedidos: [pedido(2), pedido(1)], proximoCursor: "c1" });
    carregarMais.mockResolvedValue({ tipo: "ok", pedidos: [pedido(3)], proximoCursor: null });
    await abrir();

    await userEvent.click(screen.getByRole("button", { name: "Carregar mais" }));

    expect(carregarMais).toHaveBeenCalledWith({ cursor: "c1" });
    expect(await screen.findAllByRole("link", { name: /#LB/ })).toHaveLength(3);
    expect(screen.queryByRole("button", { name: "Carregar mais" })).not.toBeInTheDocument();
  });

  it("sem próxima página não há 'Carregar mais'", async () => {
    await abrir();

    expect(screen.queryByRole("button", { name: "Carregar mais" })).not.toBeInTheDocument();
  });

  it("erro ao carregar mais avisa e mantém o botão para tentar de novo", async () => {
    listar.mockResolvedValue({ tipo: "ok", pedidos: [pedido(1)], proximoCursor: "c1" });
    carregarMais.mockResolvedValue({ tipo: "erro" });
    await abrir();

    await userEvent.click(screen.getByRole("button", { name: "Carregar mais" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível carregar mais pedidos.",
    );
    expect(screen.getByRole("button", { name: "Carregar mais" })).toBeEnabled();
  });
});
