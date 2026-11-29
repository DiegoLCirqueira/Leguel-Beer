import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/catalogo/mare-alta" }));

import { GeladeiraProvider } from "@/components/geladeira/geladeira-provider";
import ProdutoLayout from "./layout";

describe("layout do produto", () => {
  it("tem o cabeçalho com Voltar e a Geladeira e a barra inferior com Produto ativa", () => {
    render(
      <GeladeiraProvider>
        <ProdutoLayout>
          <main>Conteúdo</main>
        </ProdutoLayout>
      </GeladeiraProvider>,
    );

    expect(screen.getByRole("link", { name: "Voltar" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Geladeira, 0 unidades" })).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveTextContent("Conteúdo");
    const barra = screen.getByRole("navigation", { name: "Principal" });
    expect(within(barra).getByRole("link", { name: "Produto" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("publica a altura da barra fixa na variável CSS e reserva o espaço dela embaixo", () => {
    const { container } = render(
      <GeladeiraProvider>
        <ProdutoLayout>
          <main>x</main>
        </ProdutoLayout>
      </GeladeiraProvider>,
    );

    expect(container.firstElementChild).toHaveStyle("--altura-barra-loja: 137px");
  });
});
