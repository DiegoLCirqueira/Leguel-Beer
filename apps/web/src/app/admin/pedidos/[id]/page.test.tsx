import type { PedidoDoAdmin } from "@leguele/shared";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken, buscar, avancar, cancelar, atualizar } = vi.hoisted(() => ({
  lerToken: vi.fn(),
  buscar: vi.fn(),
  avancar: vi.fn(),
  cancelar: vi.fn(),
  atualizar: vi.fn(),
}));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken }));
vi.mock("@/lib/admin/pedidos", () => ({ buscarPedidoDoAdmin: buscar }));
vi.mock("../actions", () => ({ avancarPedidoAction: avancar, cancelarPedidoAction: cancelar }));
vi.mock("next/navigation", () => ({
  redirect: (d: string) => {
    throw new Error(`REDIRECT:${d}`);
  },
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
  useRouter: () => ({ refresh: atualizar, push: vi.fn() }),
}));

import DetalheDoPedidoAdmin from "./page";

const ID = "0f8fad5b-d9cb-469f-a165-70867728950e";
const pedido = (extra: Partial<PedidoDoAdmin> = {}): PedidoDoAdmin =>
  ({
    id: ID,
    numero: "#LB001292",
    status: "pago",
    criadoEm: "2026-11-09T19:31:00.000Z",
    validoAte: "2026-11-09T20:01:00.000Z",
    pagamento: { tipo: "pix" },
    itens: [
      { cervejaId: "a", nome: "Maré Alta", precoCentavos: 2490, quantidade: 2 },
      { cervejaId: "b", nome: "Umbu Gose", precoCentavos: 1990, quantidade: 1 },
    ],
    subtotalCentavos: 6970,
    freteCentavos: 1300,
    totalCentavos: 8270,
    enderecoDeEntrega: {
      cep: "57035-000",
      rua: "Rua Deputado José Lages",
      numero: "210",
      bairro: "Ponta Verde",
      cidade: "Maceió",
      uf: "AL",
    },
    historico: [],
    cliente: { nome: "Ana Souza", telefone: "82999990000" },
    ...extra,
  }) as PedidoDoAdmin;
const abrir = async () =>
  render(await DetalheDoPedidoAdmin({ params: Promise.resolve({ id: ID }) }));

describe("/admin/pedidos/[id]", () => {
  beforeEach(() => {
    lerToken.mockResolvedValue("tok");
    buscar.mockResolvedValue({ tipo: "ok", pedido: pedido() });
    avancar.mockReset();
    cancelar.mockReset();
    atualizar.mockReset();
  });

  it("sem sessão vai a entrar; pedido inexistente dá 404", async () => {
    lerToken.mockResolvedValue(undefined);
    await expect(abrir()).rejects.toThrow(`REDIRECT:/entrar?retorno=%2Fadmin%2Fpedidos%2F${ID}`);
    lerToken.mockResolvedValue("tok");
    buscar.mockResolvedValue({ tipo: "nao-encontrado" });
    await expect(abrir()).rejects.toThrow("NOT_FOUND");
  });

  it("mostra itens com preço da compra, valores, forma de pagamento, cliente e endereço", async () => {
    await abrir();

    expect(screen.getByRole("heading", { level: 1, name: "Pedido #LB001292" })).toBeInTheDocument();
    expect(screen.getByText("Maré Alta")).toBeInTheDocument();
    expect(screen.getByText("R$ 49,80")).toBeInTheDocument();
    expect(screen.getByText("R$ 13,00")).toBeInTheDocument();
    expect(screen.getByText("R$ 82,70")).toBeInTheDocument();
    expect(screen.getByText("Pix")).toBeInTheDocument();
    expect(screen.getByText("Ana Souza")).toBeInTheDocument();
    expect(screen.getByText("82999990000")).toBeInTheDocument();
    expect(screen.getByText(/Rua Deputado José Lages, 210/)).toBeInTheDocument();
  });

  it("Abrir no mapa leva só o endereço, em outra aba, com noopener noreferrer", async () => {
    await abrir();

    const mapa = screen.getByRole("link", { name: /Abrir no mapa/ });
    const href = mapa.getAttribute("href")!;
    expect(href).toContain("https://www.google.com/maps/search/?api=1&query=");
    expect(decodeURIComponent(href)).toContain("Rua Deputado José Lages, 210");
    expect(decodeURIComponent(href)).not.toContain("Ana Souza");
    expect(decodeURIComponent(href)).not.toContain("82999990000");
    expect(mapa).toHaveAttribute("target", "_blank");
    expect(mapa).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("retirada mostra só 'Retirada', sem endereço nem mapa", async () => {
    buscar.mockResolvedValue({
      tipo: "ok",
      pedido: pedido({ modo: "retirada", enderecoDeEntrega: undefined }),
    });
    await abrir();

    expect(screen.getByText("Retirada")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Abrir no mapa/ })).not.toBeInTheDocument();
  });

  it.each([
    ["aguardando-pagamento", ["Confirmar pagamento", "Cancelar pedido"]],
    ["pago", ["Iniciar preparo", "Cancelar pedido"]],
    ["em-preparo", ["Saiu para entrega", "Cancelar pedido"]],
    ["saiu-para-entrega", ["Marcar como entregue"]],
    ["entregue", []],
    ["cancelado", []],
  ] as const)("com o pedido %s, os botões são %j", async (status, botoes) => {
    buscar.mockResolvedValue({ tipo: "ok", pedido: pedido({ status }) });
    await abrir();

    const visiveis = screen.queryAllByRole("button").map((b) => b.textContent);
    expect(visiveis).toEqual(botoes);
  });

  it("cancelado mostra o motivo interno ao admin", async () => {
    buscar.mockResolvedValue({
      tipo: "ok",
      pedido: pedido({ status: "cancelado", motivoDoCancelamento: "Cliente desistiu" }),
    });
    await abrir();

    expect(screen.getByText("Motivo do cancelamento: Cliente desistiu")).toBeInTheDocument();
  });

  it("Iniciar preparo chama a ação com a rota certa e atualiza a tela", async () => {
    avancar.mockResolvedValue({ tipo: "ok" });
    await abrir();

    await userEvent.click(screen.getByRole("button", { name: "Iniciar preparo" }));

    expect(avancar).toHaveBeenCalledWith(ID, "iniciar-preparo");
    await vi.waitFor(() => expect(atualizar).toHaveBeenCalled());
  });

  it("conflito de status avisa e recarrega a tela com o estado novo", async () => {
    avancar.mockResolvedValue({ tipo: "conflito", mensagem: "x" });
    await abrir();

    await userEvent.click(screen.getByRole("button", { name: "Iniciar preparo" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "O pedido mudou. Atualizamos a tela.",
    );
    await vi.waitFor(() => expect(atualizar).toHaveBeenCalled());
  });

  it("dois toques no mesmo tick chamam a ação uma vez só", async () => {
    let liberar: (v: unknown) => void = () => {};
    avancar.mockReturnValue(new Promise((r) => (liberar = r)));
    await abrir();

    const botao = screen.getByRole("button", { name: "Iniciar preparo" });
    act(() => {
      fireEvent.click(botao);
      fireEvent.click(botao);
    });

    expect(avancar).toHaveBeenCalledTimes(1);
    liberar({ tipo: "ok" });
  });

  it("Cancelar pedido pede o motivo e confirmação; sem motivo não envia; Voltar desiste", async () => {
    await abrir();

    await userEvent.click(screen.getByRole("button", { name: "Cancelar pedido" }));
    await userEvent.click(screen.getByRole("button", { name: "Confirmar cancelamento" }));
    expect(cancelar).not.toHaveBeenCalled();
    expect(await screen.findByText("Informe o motivo do cancelamento.")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Voltar" }));
    expect(screen.queryByLabelText("Motivo do cancelamento")).not.toBeInTheDocument();
  });

  it("o motivo tem no máximo 120 caracteres e o cancelamento confirmado chama a ação", async () => {
    cancelar.mockResolvedValue({ tipo: "ok" });
    await abrir();

    await userEvent.click(screen.getByRole("button", { name: "Cancelar pedido" }));
    const campo = screen.getByLabelText("Motivo do cancelamento");
    expect(campo).toHaveAttribute("maxlength", "120");
    await userEvent.type(campo, "Cliente desistiu");
    await userEvent.click(screen.getByRole("button", { name: "Confirmar cancelamento" }));

    expect(cancelar).toHaveBeenCalledWith(ID, "Cliente desistiu");
    await vi.waitFor(() => expect(atualizar).toHaveBeenCalled());
  });

  it("dois toques em Confirmar cancelamento no mesmo tick cancelam uma vez só", async () => {
    let liberar: (v: unknown) => void = () => {};
    cancelar.mockReturnValue(new Promise((r) => (liberar = r)));
    await abrir();
    await userEvent.click(screen.getByRole("button", { name: "Cancelar pedido" }));
    await userEvent.type(screen.getByLabelText("Motivo do cancelamento"), "Teste");

    const botao = screen.getByRole("button", { name: "Confirmar cancelamento" });
    act(() => {
      fireEvent.click(botao);
      fireEvent.click(botao);
    });

    expect(cancelar).toHaveBeenCalledTimes(1);
    liberar({ tipo: "ok" });
  });

  it("limite de escritas e erro mostram avisos diferentes", async () => {
    avancar.mockResolvedValueOnce({ tipo: "limite" }).mockResolvedValueOnce({ tipo: "erro" });
    await abrir();

    await userEvent.click(screen.getByRole("button", { name: "Iniciar preparo" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Muitas alterações seguidas");
    await userEvent.click(screen.getByRole("button", { name: "Iniciar preparo" }));
    await vi.waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível concluir a ação"),
    );
  });

  it("o aviso de portfólio aparece só enquanto aguarda o pagamento, acima de Confirmar pagamento", async () => {
    buscar.mockResolvedValue({ tipo: "ok", pedido: pedido({ status: "aguardando-pagamento" }) });
    const { unmount } = await abrir();
    const aviso = screen.getByText(/portf[óo]lio/i);
    const confirmar = screen.getByRole("button", { name: "Confirmar pagamento" });
    expect(
      aviso.compareDocumentPosition(confirmar) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    unmount();

    buscar.mockResolvedValue({ tipo: "ok", pedido: pedido({ status: "pago" }) });
    await abrir();
    expect(screen.queryByText(/portf[óo]lio/i)).not.toBeInTheDocument();
  });
});

describe("/admin/pedidos/[id]: falha ao carregar", () => {
  it("o Tentar de novo volta à mesma página e leva a marca do foco", async () => {
    lerToken.mockResolvedValue("tok");
    buscar.mockResolvedValue({ tipo: "erro" });
    await abrir();

    const retry = screen.getByRole("link", { name: "Tentar de novo" });
    expect(retry).toHaveAttribute("href", `/admin/pedidos/${ID}`);
    expect(retry).toHaveAttribute("data-tentar-de-novo");
    // O aviso é só o texto: o link de retry fica fora do role=alert.
    const alertaDaFalha = screen.getByRole("alert");
    expect(alertaDaFalha).toHaveTextContent("Não foi possível carregar");
    expect(alertaDaFalha.querySelector("a")).toBeNull();
    expect(screen.getByRole("main")).toBeInTheDocument();
  });
});

describe("pedido do admin com cupom", () => {
  it("mostra a linha do desconto com o código", async () => {
    lerToken.mockResolvedValue("tok");
    buscar.mockResolvedValue({
      tipo: "ok",
      pedido: pedido({ cupom: "LEGUELE10", descontoCentavos: 697, totalCentavos: 7573 }),
    });
    await abrir();

    expect(screen.getByText("Desconto (LEGUELE10)").nextSibling).toHaveTextContent("- R$ 6,97");
  });
});
