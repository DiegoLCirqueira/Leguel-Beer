import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CarregandoEdicaoDeEndereco from "./loading";

describe("carregamento de /conta/enderecos/[id]/editar", () => {
  it("avisa o leitor de tela: Carregando o endereço", () => {
    render(<CarregandoEdicaoDeEndereco />);

    expect(screen.getByRole("status")).toHaveTextContent("Carregando o endereço");
  });

  it("é o main da tela, com a mesma largura, e desenha blocos no lugar do conteúdo", () => {
    const { container } = render(<CarregandoEdicaoDeEndereco />);

    expect(screen.getByRole("main")).toHaveClass("max-w-md");
    expect(container.querySelectorAll('[aria-hidden="true"].animate-pulse').length).toBeGreaterThan(
      0,
    );
  });
});
