import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CarregandoConfirmacao from "./loading";

describe("carregamento de /pedido/[id]/confirmado", () => {
  it("avisa o leitor de tela: Carregando a confirmação do pedido", () => {
    render(<CarregandoConfirmacao />);

    expect(screen.getByRole("status")).toHaveTextContent("Carregando a confirmação do pedido");
  });

  it("é o main da tela, com a mesma largura, e desenha blocos no lugar do conteúdo", () => {
    const { container } = render(<CarregandoConfirmacao />);

    expect(screen.getByRole("main")).toHaveClass("max-w-md");
    expect(container.querySelectorAll('[aria-hidden="true"].animate-pulse').length).toBeGreaterThan(
      0,
    );
  });
});
