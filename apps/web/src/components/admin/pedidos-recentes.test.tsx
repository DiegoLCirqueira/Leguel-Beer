import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PedidosRecentes } from "./pedidos-recentes";

const pedido = (n: number, extra = {}) => ({
  id: `p-${n}`,
  numero: `#LB000${n}`,
  status: "pago" as const,
  criadoEm: "2026-12-10T15:42:00.000Z",
  totalCentavos: 8990,
  bairro: "Farol",
  ...extra,
});

describe("PedidosRecentes", () => {
  it("mostra título, Ver todos e cada pedido com número, total e o selo do status real, com link ao detalhe", () => {
    render(<PedidosRecentes pedidos={[pedido(1), pedido(2, { status: "saiu-para-entrega" })]} />);

    expect(screen.getByRole("heading", { level: 2, name: "Pedidos recentes" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ver todos/ })).toHaveAttribute(
      "href",
      "/admin/pedidos",
    );
    const itens = screen.getAllByRole("listitem");
    expect(itens).toHaveLength(2);
    expect(within(itens[0]!).getByText("#LB0001")).toBeInTheDocument();
    expect(within(itens[0]!).getByText("R$ 89,90")).toBeInTheDocument();
    expect(within(itens[0]!).getByText("Pago")).toBeInTheDocument();
    expect(within(itens[1]!).getByText("Saiu para entrega")).toBeInTheDocument();
    expect(within(itens[0]!).getByRole("link")).toHaveAttribute("href", "/admin/pedidos/p-1");
  });

  it("leva só os 4 mais recentes", () => {
    render(<PedidosRecentes pedidos={[1, 2, 3, 4, 5].map((n) => pedido(n))} />);

    expect(screen.getAllByRole("listitem")).toHaveLength(4);
  });

  it("sem pedidos mostra o estado vazio", () => {
    render(<PedidosRecentes pedidos={[]} />);

    expect(screen.getByText("Nenhum pedido ainda.")).toBeInTheDocument();
  });
});
