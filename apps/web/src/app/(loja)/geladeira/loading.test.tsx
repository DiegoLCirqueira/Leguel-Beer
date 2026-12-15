import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CarregandoGeladeira from "./loading";

describe("carregamento de /geladeira", () => {
  it("avisa o leitor de tela: Carregando a Geladeira", () => {
    render(<CarregandoGeladeira />);

    expect(screen.getByRole("status")).toHaveTextContent("Carregando a Geladeira");
  });

  it("é o main da tela, com a mesma largura, e desenha blocos no lugar do conteúdo", () => {
    const { container } = render(<CarregandoGeladeira />);

    expect(screen.getByRole("main")).toHaveClass("max-w-md");
    expect(container.querySelectorAll('[aria-hidden="true"].animate-pulse').length).toBeGreaterThan(
      0,
    );
  });
});
