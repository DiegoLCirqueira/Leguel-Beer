import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/catalogo/mare-alta" }));

import { GeladeiraProvider } from "@/components/geladeira/geladeira-provider";
import ProdutoLayout from "./layout";

describe("layout do produto", () => {
  it("tem o cabeçalho com Voltar e a barra inferior com Produto ativa", () => {
    render(
      <GeladeiraProvider>
        <ProdutoLayout>
          <main>Conteúdo</main>
        </ProdutoLayout>
      </GeladeiraProvider>,
    );

    expect(screen.getByRole("link", { name: "Voltar" })).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveTextContent("Conteúdo");
    const barra = screen.getByRole("navigation", { name: "Principal" });
    expect(within(barra).getByRole("link", { name: "Produtos" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("depois de um Tentar de novo que dá certo, o foco vai ao título da página, e não ao body", async () => {
    const pagina = (comErro: boolean) => (
      <GeladeiraProvider>
        <ProdutoLayout>
          <main>
            <h1>Maré Alta</h1>
            {comErro ? (
              <a href="#tentar" data-tentar-de-novo>
                Tentar de novo
              </a>
            ) : (
              <p>Pronto.</p>
            )}
          </main>
        </ProdutoLayout>
      </GeladeiraProvider>
    );
    const { rerender } = render(pagina(true));
    await userEvent.click(screen.getByRole("link", { name: "Tentar de novo" }));

    await act(async () => rerender(pagina(false)));

    await waitFor(() =>
      expect(screen.getByRole("heading", { level: 1, name: "Maré Alta" })).toHaveFocus(),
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

    expect(container.firstElementChild).toHaveStyle("--altura-barra-loja: 152px");
  });
});
