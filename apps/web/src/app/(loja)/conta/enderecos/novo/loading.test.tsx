import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CarregandoNovoEndereco from "./loading";

describe("carregamento de /conta/enderecos/novo", () => {
  it("avisa o leitor de tela: Carregando o formulário de endereço", () => {
    render(<CarregandoNovoEndereco />);

    expect(screen.getByRole("status")).toHaveTextContent("Carregando o formulário de endereço");
  });

  it("é o main da tela, com a mesma largura, e desenha blocos no lugar do conteúdo", () => {
    const { container } = render(<CarregandoNovoEndereco />);

    expect(screen.getByRole("main")).toHaveClass("max-w-md");
    expect(container.querySelectorAll('[aria-hidden="true"].animate-pulse').length).toBeGreaterThan(
      0,
    );
  });
});
