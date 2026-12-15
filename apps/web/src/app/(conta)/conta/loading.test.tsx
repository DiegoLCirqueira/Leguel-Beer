import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CarregandoConta from "./loading";

describe("carregamento de /conta", () => {
  it("avisa o leitor de tela: Carregando sua conta", () => {
    render(<CarregandoConta />);

    expect(screen.getByRole("status")).toHaveTextContent("Carregando sua conta");
  });

  it("é o main da tela, com a mesma largura, e desenha blocos no lugar do conteúdo", () => {
    const { container } = render(<CarregandoConta />);

    expect(screen.getByRole("main")).toHaveClass("max-w-md");
    expect(container.querySelectorAll('[aria-hidden="true"].animate-pulse').length).toBeGreaterThan(
      0,
    );
  });
});
