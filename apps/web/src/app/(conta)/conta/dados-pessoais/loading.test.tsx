import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CarregandoDadosPessoais from "./loading";

describe("carregamento de /conta/dados-pessoais", () => {
  it("avisa o leitor de tela: Carregando seus dados pessoais", () => {
    render(<CarregandoDadosPessoais />);

    expect(screen.getByRole("status")).toHaveTextContent("Carregando seus dados pessoais");
  });

  it("é o main da tela, com a mesma largura, e desenha blocos no lugar do conteúdo", () => {
    const { container } = render(<CarregandoDadosPessoais />);

    expect(screen.getByRole("main")).toHaveClass("max-w-md");
    expect(container.querySelectorAll('[aria-hidden="true"].animate-pulse').length).toBeGreaterThan(
      0,
    );
  });
});
