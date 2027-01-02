import type { PedidoCriado } from "@leguele/shared";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PagamentoConfirmado } from "./pagamento-confirmado";

const pedido: PedidoCriado = {
  id: "p1",
  numero: "#LB482731",
  status: "pago",
  criadoEm: "2026-12-04T10:00:00.000Z",
  validoAte: "2026-12-04T10:30:00.000Z",
  modo: "entrega",
  pagamento: { tipo: "cartao", parcelas: 3 },
  itens: [
    { cervejaId: "a", nome: "Maré Alta", precoCentavos: 3200, quantidade: 2 },
    { cervejaId: "b", nome: "Umbu Gose", precoCentavos: 2800, quantidade: 1 },
  ],
  subtotalCentavos: 9200,
  freteCentavos: 1500,
  totalCentavos: 10700,
};

describe("PagamentoConfirmado", () => {
  it("mostra o título, o número do pedido e o resumo gravado no pedido", () => {
    render(<PagamentoConfirmado pedido={pedido} />);

    expect(screen.getByRole("heading", { level: 1, name: "Pagamento confirmado" })).toBeVisible();
    expect(screen.getByText("#LB482731")).toBeVisible();
    const resumo = screen.getByRole("region", { name: "Resumo do pedido" });
    expect(within(resumo).getByText("Subtotal (3 itens)")).toBeVisible();
    expect(within(resumo).getByText("R$ 92,00")).toBeVisible();
    expect(within(resumo).getByText("R$ 15,00")).toBeVisible();
    expect(within(resumo).getByText("R$ 107,00")).toBeVisible();
  });

  it("frete zero aparece como Grátis", () => {
    render(<PagamentoConfirmado pedido={{ ...pedido, freteCentavos: 0, totalCentavos: 9200 }} />);

    expect(screen.getByText("Grátis")).toBeVisible();
  });

  it("tem o aviso de portfólio e as duas saídas, sem dado de cartão", () => {
    render(<PagamentoConfirmado pedido={pedido} />);

    expect(screen.getByRole("note")).toHaveTextContent(/projeto sem fins lucrativos/);
    expect(screen.getByRole("link", { name: "Meus pedidos" })).toHaveAttribute(
      "href",
      "/conta/pedidos",
    );
    expect(screen.getByRole("link", { name: "Voltar ao catálogo" })).toHaveAttribute(
      "href",
      "/catalogo",
    );
    expect(document.body).not.toHaveTextContent(/final \d|cvv|validade do cartão|3x/i);
  });
});

describe("PagamentoConfirmado com cupom", () => {
  it("mostra a linha do desconto e o total já descontado", () => {
    render(
      <PagamentoConfirmado
        pedido={{ ...pedido, cupom: "LEGUELE10", descontoCentavos: 920, totalCentavos: 9780 }}
      />,
    );

    expect(screen.getByText("Desconto (LEGUELE10)").nextSibling).toHaveTextContent("- R$ 9,20");
    expect(screen.getByText("Total").nextSibling).toHaveTextContent("R$ 97,80");
  });

  it("sem cupom não há linha de desconto", () => {
    render(<PagamentoConfirmado pedido={pedido} />);

    expect(screen.queryByText(/Desconto/)).toBeNull();
  });
});
