import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CarregandoCheckout from "./loading";

describe("carregamento de /checkout", () => {
  it("avisa o leitor de tela: Carregando o checkout", () => {
    render(<CarregandoCheckout />);

    expect(screen.getByRole("status")).toHaveTextContent("Carregando o checkout");
  });

  it("é o main da tela, com a mesma largura, e desenha blocos no lugar do conteúdo", () => {
    const { container } = render(<CarregandoCheckout />);

    expect(screen.getByRole("main")).toHaveClass("max-w-md");
    expect(container.querySelectorAll('[aria-hidden="true"].animate-pulse').length).toBeGreaterThan(
      0,
    );
  });
});
