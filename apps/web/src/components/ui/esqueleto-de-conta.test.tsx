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
});
