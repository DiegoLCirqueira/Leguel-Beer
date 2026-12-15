import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EsqueletoDeConta } from "./esqueleto-de-conta";

describe("EsqueletoDeConta", () => {
  it("avisa o leitor de tela com o texto dado e desenha só decoração", () => {
    const { container } = render(<EsqueletoDeConta aviso="Carregando seus pedidos" linhas={3} />);

    expect(screen.getByRole("status")).toHaveTextContent("Carregando seus pedidos");
    // título + 3 linhas
    expect(container.querySelectorAll('[aria-hidden="true"].animate-pulse')).toHaveLength(4);
    expect(screen.queryByRole("heading")).toBeNull();
  });

  it("vira um div quando já está dentro de outro main (a vitrine)", () => {
    const { container } = render(<EsqueletoDeConta aviso="x" elemento="div" />);

    expect(container.querySelector("main")).toBeNull();
    expect(container.firstElementChild?.tagName).toBe("DIV");
  });

  it("o título nunca passa da largura da tela: tem largura máxima de 100%", () => {
    const { container } = render(<EsqueletoDeConta aviso="x" />);

    // Em 195 px o w-56 fixo (224 px) vazava 61 px para fora da vitrine (E2E card-cerveja).
    expect(container.querySelector('[aria-hidden="true"].animate-pulse')).toHaveClass("max-w-full");
  });
});
