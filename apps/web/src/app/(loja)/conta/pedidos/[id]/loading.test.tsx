import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CarregandoPedido from "./loading";

describe("carregamento de /conta/pedidos/[id]", () => {
  it("avisa o leitor de tela: Carregando o pedido", () => {
    render(<CarregandoPedido />);

    expect(screen.getByRole("status")).toHaveTextContent("Carregando o pedido");
  });
});
