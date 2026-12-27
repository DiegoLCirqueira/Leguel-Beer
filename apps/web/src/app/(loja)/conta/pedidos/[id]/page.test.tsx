import type { PedidoDoCliente } from "@leguele/shared";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken, buscar, confirmar, atualizar } = vi.hoisted(() => ({
  lerToken: vi.fn(),
  buscar: vi.fn(),
  confirmar: vi.fn(),
  atualizar: vi.fn(),
}));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken }));
vi.mock("@/lib/pedidos/buscar", () => ({ buscarPedido: buscar }));
vi.mock("./actions", () => ({ confirmarPagamentoDoPedidoAction: confirmar }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/conta/pedidos/1",
  redirect: (destino: string) => {
    throw new Error(`REDIRECT:${destino}`);
  },
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
  useRouter: () => ({ refresh: atualizar }),
}));

import { GeladeiraProvider } from "@/components/geladeira/geladeira-provider";
import DetalheDoPedido from "./page";

const ID = "0f8fad5b-d9cb-469f-a165-70867728950e";
const pedido = (extra: Partial<PedidoDoCliente> = {}): PedidoDoCliente =>
  ({
    id: ID,
    numero: "#LB001292",
    status: "em-preparo",
    criadoEm: "2026-11-09T19:31:00.000Z",
    validoAte: "2026-11-09T20:01:00.000Z",
    pagamento: { tipo: "cartao", parcelas: 1 },
    itens: [
      { cervejaId: "a", nome: "Leguelé IPA", precoCentavos: 2490, quantidade: 2 },
      { cervejaId: "b", nome: "Leguelé Pilsen", precoCentavos: 1990, quantidade: 1 },
    ],
    subtotalCentavos: 6970,
    freteCentavos: 0,
    totalCentavos: 6970,
    enderecoDeEntrega: {
      cep: "57035-000",
      rua: "Rua Deputado José Lages",
      numero: "210",
      bairro: "Ponta Verde",
      cidade: "Maceió",
      uf: "AL",
    },
    historico: [],
    ...extra,
  }) as PedidoDoCliente;

const abrir = async () =>
  render(await DetalheDoPedido({ params: Promise.resolve({ id: ID }) }), {
    wrapper: GeladeiraProvider,
  });

describe("/conta/pedidos/[id]", () => {
  beforeEach(() => {
    lerToken.mockResolvedValue("tok");
    buscar.mockResolvedValue({ tipo: "ok", pedido: pedido() });
    confirmar.mockReset();
    atualizar.mockReset();
  });

  it("sem sessão vai a entrar; pedido inexistente ou alheio dá 404", async () => {
    lerToken.mockResolvedValue(undefined);
    await expect(abrir()).rejects.toThrow(`REDIRECT:/entrar?retorno=%2Fconta%2Fpedidos%2F${ID}`);
    lerToken.mockResolvedValue("tok");
    buscar.mockResolvedValue({ tipo: "nao-encontrado" });
    await expect(abrir()).rejects.toThrow("NOT_FOUND");
  });

  it("erro ao carregar mostra o aviso e 'Tentar de novo'", async () => {
    buscar.mockResolvedValue({ tipo: "erro" });
    await abrir();

    expect(screen.getByText("Não foi possível carregar este pedido.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tentar de novo" })).toBeInTheDocument();
    expect(screen.getByRole("alert").querySelector("a")).toBeNull();
  });

  it("mostra título, cartão do pedido, itens, valores, endereço e forma de pagamento sem dado de cartão", async () => {
    await abrir();

    expect(
      screen.getByRole("heading", { level: 1, name: "Detalhe do pedido" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Pedido N° #LB001292")).toBeInTheDocument();
    const itens = screen.getByRole("region", { name: "Itens do pedido" });
    expect(within(itens).getByText("Leguelé IPA")).toBeInTheDocument();
    expect(within(itens).getByText("2 un")).toBeInTheDocument();
    expect(within(itens).getByText("R$ 49,80")).toBeInTheDocument();
    const valores = screen.getByRole("region", { name: "Valores do pedido" });
    expect(within(valores).getByText("Subtotal")).toBeInTheDocument();
    expect(within(valores).getByText("Frete")).toBeInTheDocument();
    expect(within(valores).getByText("Total do pedido")).toBeInTheDocument();
    expect(screen.getByText(/Rua Deputado José Lages, 210/)).toBeInTheDocument();
    expect(screen.getByText("Cartão de crédito")).toBeInTheDocument();
    expect(screen.queryByText(/final \d{4}/)).not.toBeInTheDocument();
    expect(screen.queryByText(/contato conosco/)).not.toBeInTheDocument();
  });

  it("retirada mostra só 'Retirada', sem endereço", async () => {
    buscar.mockResolvedValue({
      tipo: "ok",
      pedido: pedido({ modo: "retirada", enderecoDeEntrega: undefined }),
    });
    await abrir();

    expect(screen.getByText("Retirada")).toBeInTheDocument();
    expect(screen.queryByText(/Ponta Verde/)).not.toBeInTheDocument();
  });

  it("as 5 etapas marcam concluídas, a atual e as por vir", async () => {
    await abrir();

    const etapas = screen.getAllByRole("listitem").filter((li) => li.hasAttribute("data-etapa"));
    expect(etapas.map((e) => e.getAttribute("data-etapa"))).toEqual([
      "concluida",
      "concluida",
      "atual",
      "futura",
      "futura",
    ]);
    expect(etapas[2]).toHaveAttribute("aria-current", "step");
  });

  it("cancelado termina as etapas com 'Cancelado' em vermelho, sem motivo", async () => {
    buscar.mockResolvedValue({
      tipo: "ok",
      pedido: pedido({
        status: "cancelado",
        historico: [
          { status: "aguardando-pagamento", em: "2026-11-09T19:31:00.000Z" },
          { status: "cancelado", em: "2026-11-09T20:01:00.000Z" },
        ],
      }),
    });
    await abrir();

    const etapas = screen.getAllByRole("listitem").filter((li) => li.hasAttribute("data-etapa"));
    expect(etapas.at(-1)).toHaveTextContent("Cancelado");
    expect(etapas.at(-1)).toHaveAttribute("data-etapa", "cancelada");
  });

  it("o aviso de portfólio (pagamento simulado) aparece só com o pedido aguardando pagamento", async () => {
    buscar.mockResolvedValue({ tipo: "ok", pedido: pedido({ status: "aguardando-pagamento" }) });
    const { unmount } = await abrir();
    expect(screen.getByText(/portfólio/i)).toBeInTheDocument();
    unmount();

    buscar.mockResolvedValue({ tipo: "ok", pedido: pedido({ status: "pago" }) });
    await abrir();
    expect(screen.queryByText(/portfólio/i)).not.toBeInTheDocument();
  });

  it("'Voltar aos pedidos' leva à lista e 'Confirmar pagamento' só existe com o pedido aguardando pagamento", async () => {
    await abrir();
    expect(screen.getByRole("link", { name: /Voltar aos pedidos/ })).toHaveAttribute(
      "href",
      "/conta/pedidos",
    );
    expect(screen.queryByRole("button", { name: /Confirmar pagamento/ })).not.toBeInTheDocument();
  });

  it("'Confirmar pagamento' chama a ação e atualiza a tela; falha avisa", async () => {
    buscar.mockResolvedValue({
      tipo: "ok",
      pedido: pedido({ status: "aguardando-pagamento" }),
    });
    confirmar.mockResolvedValueOnce({ tipo: "erro" }).mockResolvedValueOnce({ tipo: "ok" });
    await abrir();

    await userEvent.click(screen.getByRole("button", { name: /Confirmar pagamento/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível confirmar o pagamento.",
    );
    await userEvent.click(screen.getByRole("button", { name: /Confirmar pagamento/ }));
    expect(confirmar).toHaveBeenCalledWith(ID);
    await vi.waitFor(() => expect(atualizar).toHaveBeenCalled());
  });
});
