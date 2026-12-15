import { render, screen } from "@testing-library/react";
import { STATUS_DO_PEDIDO } from "@leguele/shared";
import { describe, expect, it } from "vitest";
import { SeloDoStatus } from "./selo-do-status";

describe("SeloDoStatus", () => {
  it.each([
    ["aguardando-pagamento", "Aguardando pagamento"],
    ["pago", "Pago"],
    ["em-preparo", "Em preparo"],
    ["saiu-para-entrega", "Saiu para entrega"],
    ["entregue", "Entregue"],
    ["cancelado", "Cancelado"],
  ] as const)("o status %s mostra o rótulo '%s'", (status, rotulo) => {
    render(<SeloDoStatus status={status} />);

    expect(screen.getByText(rotulo)).toBeInTheDocument();
  });

  it("cobre todos os status do pedido", () => {
    expect(STATUS_DO_PEDIDO).toHaveLength(6);
  });

  it("cada status tem cor própria nas classes, e o ícone é decorativo", () => {
    const { container, rerender } = render(<SeloDoStatus status="em-preparo" />);
    const preparo = container.firstElementChild?.className;
    rerender(<SeloDoStatus status="saiu-para-entrega" />);
    const entrega = container.firstElementChild?.className;
    rerender(<SeloDoStatus status="entregue" />);

    expect(preparo).not.toBe(entrega);
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });
});
