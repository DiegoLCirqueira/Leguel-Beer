import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LojaHeader } from "./loja-header";

describe("LojaHeader", () => {
  it("mostra o logo, que leva à home, e não tem o ícone da Geladeira no topo", () => {
    render(<LojaHeader />);

    expect(screen.getByRole("link", { name: "Leguelé Beer, início" })).toHaveAttribute("href", "/");
    expect(screen.queryByRole("link", { name: /Geladeira/ })).not.toBeInTheDocument();
  });

  it("o botão do perfil é um círculo com contorno lima", () => {
    render(<LojaHeader />);

    expect(screen.getByRole("link", { name: "Minha conta" })).toHaveClass(
      "rounded-full",
      "border-primaria",
    );
  });

  it("tem o ícone da conta à esquerda e a folhagem decorativa escondida do leitor de tela", () => {
    const { container } = render(<LojaHeader />);

    expect(screen.getByRole("link", { name: "Minha conta" })).toHaveAttribute("href", "/conta");
    const folhagens = container.querySelectorAll('img[src*="folhagem"]');
    expect(folhagens.length).toBe(2);
    folhagens.forEach((f) => expect(f).toHaveAttribute("alt", ""));
  });
});
