import type { PedidoDoCliente } from "@leguele/shared";
import { act, render as renderizar, screen, type RenderOptions } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { atualizar } = vi.hoisted(() => ({ atualizar: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: atualizar }),
  usePathname: () => "/conta/pedidos/1",
}));
const { confirmar } = vi.hoisted(() => ({ confirmar: vi.fn() }));
vi.mock("@/app/(loja)/conta/pedidos/[id]/actions", () => ({
  confirmarPagamentoDoPedidoAction: confirmar,
  buscarDisponiveisAction: vi.fn(),
}));

import { GeladeiraProvider } from "@/components/geladeira/geladeira-provider";
import { DetalheDoPedidoConteudo } from "./detalhe-do-pedido";

// O botão "Comprar novamente" (pedido entregue/cancelado) lê a Geladeira.
const render = (ui: React.ReactElement, opcoes?: RenderOptions) =>
  renderizar(ui, { wrapper: GeladeiraProvider, ...opcoes });

const pedido = (extra: Partial<PedidoDoCliente> = {}): PedidoDoCliente =>
  ({
    id: "0f8fad5b-d9cb-469f-a165-70867728950e",
    numero: "#LB001292",
    status: "em-preparo",
    criadoEm: "2026-11-09T19:31:00.000Z",
    validoAte: "2026-11-09T20:01:00.000Z",
    pagamento: { tipo: "cartao", parcelas: 1 },
    itens: [{ cervejaId: "a", nome: "Leguelé IPA", precoCentavos: 2490, quantidade: 2 }],
    subtotalCentavos: 4980,
    freteCentavos: 0,
    totalCentavos: 4980,
    historico: [{ status: "em-preparo", em: "2026-11-09T19:40:00.000Z" }],
    ...extra,
  }) as PedidoDoCliente;

beforeEach(() => {
  atualizar.mockReset();
  confirmar.mockReset();
});

describe("DetalheDoPedidoConteudo: Atualizar", () => {
  it("tem o botão Atualizar, que relê o pedido e deixa o foco nele", async () => {
    render(<DetalheDoPedidoConteudo pedido={pedido()} />);
    const botao = screen.getByRole("button", { name: "Atualizar" });

    await userEvent.click(botao);

    expect(atualizar).toHaveBeenCalledTimes(1);
    expect(botao).toHaveFocus();
  });

  it("se o pedido mudou depois do toque, anuncia Pedido atualizado (role=status)", async () => {
    const { rerender } = render(<DetalheDoPedidoConteudo pedido={pedido()} />);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    await userEvent.click(screen.getByRole("button", { name: "Atualizar" }));

    await act(async () =>
      rerender(
        <DetalheDoPedidoConteudo
          pedido={pedido({
            status: "saiu-para-entrega",
            historico: [
              { status: "em-preparo", em: "2026-11-09T19:40:00.000Z" },
              { status: "saiu-para-entrega", em: "2026-11-09T20:10:00.000Z" },
            ],
          })}
        />,
      ),
    );

    expect(screen.getByRole("status")).toHaveTextContent("Pedido atualizado");
  });

  it("se o pedido não mudou, não anuncia nada", async () => {
    const { rerender } = render(<DetalheDoPedidoConteudo pedido={pedido()} />);
    await userEvent.click(screen.getByRole("button", { name: "Atualizar" }));

    await act(async () => rerender(<DetalheDoPedidoConteudo pedido={pedido()} />));

    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("sem tocar em Atualizar, uma mudança do pedido não anuncia nada", async () => {
    const { rerender } = render(<DetalheDoPedidoConteudo pedido={pedido()} />);

    await act(async () =>
      rerender(<DetalheDoPedidoConteudo pedido={pedido({ status: "entregue" })} />),
    );

    // O 1º role=status é o do Atualizar (o do "Comprar novamente" vem depois, no fim da tela).
    expect(screen.getAllByRole("status")[0]).toBeEmptyDOMElement();
  });

  it("tocou sem mudar e depois mudou por outro caminho (Confirmar pagamento): não anuncia", async () => {
    confirmar.mockResolvedValue({ tipo: "ok" });
    const aguardando = pedido({
      status: "aguardando-pagamento",
      historico: [{ status: "aguardando-pagamento", em: "2026-11-09T19:31:00.000Z" }],
    });
    const { rerender } = render(<DetalheDoPedidoConteudo pedido={aguardando} />);
    await userEvent.click(screen.getByRole("button", { name: "Atualizar" }));
    await act(async () => rerender(<DetalheDoPedidoConteudo pedido={aguardando} />));

    await userEvent.click(screen.getByRole("button", { name: "Confirmar pagamento" }));
    await act(async () =>
      rerender(
        <DetalheDoPedidoConteudo
          pedido={pedido({
            status: "pago",
            historico: [
              { status: "aguardando-pagamento", em: "2026-11-09T19:31:00.000Z" },
              { status: "pago", em: "2026-11-09T19:35:00.000Z" },
            ],
          })}
        />,
      ),
    );

    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("depois de anunciar, uma mudança seguinte sem novo toque não anuncia de novo", async () => {
    const { rerender } = render(<DetalheDoPedidoConteudo pedido={pedido()} />);
    await userEvent.click(screen.getByRole("button", { name: "Atualizar" }));
    await act(async () =>
      rerender(<DetalheDoPedidoConteudo pedido={pedido({ status: "saiu-para-entrega" })} />),
    );
    expect(screen.getByRole("status")).toHaveTextContent("Pedido atualizado");
    await userEvent.click(screen.getByRole("button", { name: "Atualizar" }));
    await act(async () =>
      rerender(<DetalheDoPedidoConteudo pedido={pedido({ status: "saiu-para-entrega" })} />),
    );

    // O toque novo limpa o aviso antigo; nada mudou, então nada é anunciado.
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  describe("itens do pedido (miniatura e volume)", () => {
    const comItens = (itens: Record<string, unknown>[]) =>
      pedido({ itens } as unknown as Partial<PedidoDoCliente>);
    const base = { cervejaId: "a", nome: "Leguelé IPA", precoCentavos: 2490, quantidade: 2 };

    it("com volume e imagem, mostra '600 ml • 2 un' e a miniatura (decorativa)", () => {
      render(
        <DetalheDoPedidoConteudo
          pedido={comItens([{ ...base, volumeMl: 600, imagemUrl: "https://img.test/ipa.png" }])}
        />,
      );

      const item = screen.getByText("Leguelé IPA").closest("li") as HTMLElement;
      expect(item).toHaveTextContent("600 ml • 2 un");
      const foto = item.querySelector("img");
      expect(foto).not.toBeNull();
      expect(foto).toHaveAttribute("alt", "");
    });

    it("sem volume nem imagem (ausentes ou nulos), fica como hoje: só '2 un' e sem foto", () => {
      render(
        <DetalheDoPedidoConteudo
          pedido={comItens([{ ...base, volumeMl: null, imagemUrl: null }])}
        />,
      );

      const item = screen.getByText("Leguelé IPA").closest("li") as HTMLElement;
      expect(item).toHaveTextContent(/^Leguelé IPA2 unR\$\s49,80$/);
      expect(item.querySelector("img")).toBeNull();
    });

    it("só o volume: mostra o volume sem foto; só a imagem: foto e só '2 un'", () => {
      const { unmount } = render(
        <DetalheDoPedidoConteudo pedido={comItens([{ ...base, volumeMl: 330 }])} />,
      );
      let item = screen.getByText("Leguelé IPA").closest("li") as HTMLElement;
      expect(item).toHaveTextContent("330 ml • 2 un");
      expect(item.querySelector("img")).toBeNull();
      unmount();

      render(
        <DetalheDoPedidoConteudo
          pedido={comItens([{ ...base, imagemUrl: "https://img.test/a.png" }])}
        />,
      );
      item = screen.getByText("Leguelé IPA").closest("li") as HTMLElement;
      expect(item).toHaveTextContent(/2 un/);
      expect(item).not.toHaveTextContent("ml");
      expect(item.querySelector("img")).not.toBeNull();
    });
  });

  describe("Comprar novamente", () => {
    it.each(["entregue", "cancelado"] as const)("aparece no pedido %s", (status) => {
      render(<DetalheDoPedidoConteudo pedido={pedido({ status })} />, {
        wrapper: GeladeiraProvider,
      });

      expect(screen.getByRole("button", { name: "Comprar novamente" })).toBeInTheDocument();
    });

    it.each(["aguardando-pagamento", "pago", "em-preparo", "saiu-para-entrega"] as const)(
      "não aparece no pedido %s",
      (status) => {
        render(<DetalheDoPedidoConteudo pedido={pedido({ status })} />, {
          wrapper: GeladeiraProvider,
        });

        expect(screen.queryByRole("button", { name: "Comprar novamente" })).toBeNull();
      },
    );
  });
});

describe("DetalheDoPedidoConteudo com cupom", () => {
  it("mostra a linha do desconto; sem cupom, não", () => {
    const { rerender } = render(
      <DetalheDoPedidoConteudo pedido={pedido({ cupom: "LEGUELE10", descontoCentavos: 500 })} />,
    );
    expect(screen.getByText("Desconto (LEGUELE10)").nextSibling).toHaveTextContent("- R$ 5,00");

    rerender(<DetalheDoPedidoConteudo pedido={pedido()} />);
    expect(screen.queryByText(/Desconto/)).toBeNull();
  });
});
