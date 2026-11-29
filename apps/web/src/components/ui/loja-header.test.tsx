import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LojaHeader } from "./loja-header";

describe("LojaHeader", () => {
  it("mostra o logo, que leva à home, e a Geladeira com o contador recebido", () => {
    render(<LojaHeader count={3} />);

    expect(screen.getByRole("link", { name: "Leguelé Beer, início" })).toHaveAttribute("href", "/");
    const geladeira = screen.getByRole("link", { name: "Geladeira, 3 unidades" });
    expect(geladeira).toHaveAttribute("href", "/geladeira");
    expect(geladeira).toHaveTextContent("3");
  });

  it("com a Geladeira vazia não mostra o número, e com um item usa o singular", () => {
    const { rerender } = render(<LojaHeader count={0} />);
    expect(screen.getByRole("link", { name: "Geladeira, 0 unidades" })).not.toHaveTextContent("0");

    rerender(<LojaHeader count={1} />);

    expect(screen.getByRole("link", { name: "Geladeira, 1 unidade" })).toBeInTheDocument();
  });

  it("tem o ícone da conta à esquerda e a folhagem decorativa escondida do leitor de tela", () => {
    const { container } = render(<LojaHeader count={0} />);

    expect(screen.getByRole("link", { name: "Minha conta" })).toHaveAttribute("href", "/conta");
    const folhagens = container.querySelectorAll('img[src*="folhagem"]');
    expect(folhagens.length).toBe(2);
    folhagens.forEach((f) => expect(f).toHaveAttribute("alt", ""));
  });
});
