import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CarregandoPagamento from "./loading";

describe("carregamento de /checkout/pagamento", () => {
  it("avisa o leitor de tela: Carregando o pagamento", () => {
    render(<CarregandoPagamento />);

    expect(screen.getByRole("status")).toHaveTextContent("Carregando o pagamento");
  });

  it("é o main da tela, com a mesma largura, e desenha blocos no lugar do conteúdo", () => {
    const { container } = render(<CarregandoPagamento />);

    expect(screen.getByRole("main")).toHaveClass("max-w-md");
    expect(container.querySelectorAll('[aria-hidden="true"].animate-pulse').length).toBeGreaterThan(
      0,
    );
  });
});
