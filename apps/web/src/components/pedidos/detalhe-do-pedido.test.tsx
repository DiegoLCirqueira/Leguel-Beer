import type { PedidoDoCliente } from "@leguele/shared";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { atualizar } = vi.hoisted(() => ({ atualizar: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: atualizar }) }));
vi.mock("@/app/(loja)/conta/pedidos/[id]/actions", () => ({
  confirmarPagamentoDoPedidoAction: vi.fn(),
}));

import { DetalheDoPedidoConteudo } from "./detalhe-do-pedido";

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

beforeEach(() => atualizar.mockReset());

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

    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });
});
