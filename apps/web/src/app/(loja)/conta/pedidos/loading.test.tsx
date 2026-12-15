import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CarregandoPedidos from "./loading";

describe("carregamento de /conta/pedidos", () => {
  it("avisa o leitor de tela: Carregando seus pedidos", () => {
    render(<CarregandoPedidos />);

    expect(screen.getByRole("status")).toHaveTextContent("Carregando seus pedidos");
  });
});
