import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { caminho } = vi.hoisted(() => ({ caminho: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: caminho }));
vi.mock("@/app/sair/actions", () => ({ sairAction: vi.fn() }));

import AdminLayout from "./layout";

describe("layout do admin", () => {
  beforeEach(() => caminho.mockReturnValue("/admin"));

  it("tem o selo Admin, o botão Sair e o conteúdo, sem a barra da loja", () => {
    render(
      <AdminLayout>
        <p>conteúdo</p>
      </AdminLayout>,
    );

    expect(screen.getByText("Admin")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sair" })).toBeInTheDocument();
    expect(screen.getByText("conteúdo")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Catálogo" })).not.toBeInTheDocument();
  });

  it("o selo Admin, o logo e o Sair ficam num <header> (landmark banner), fora do conteúdo", () => {
    render(
      <AdminLayout>
        <p>conteúdo</p>
      </AdminLayout>,
    );

    const topo = screen.getByRole("banner");
    expect(within(topo).getByText("Admin")).toBeInTheDocument();
    expect(within(topo).getByRole("img", { name: "Leguelé Beer" })).toBeInTheDocument();
    expect(within(topo).getByRole("button", { name: "Sair" })).toBeInTheDocument();
    expect(within(topo).queryByText("conteúdo")).not.toBeInTheDocument();
  });

  it("as abas são Resumo, Produtos, Estoque e Pedidos, e a atual leva aria-current", () => {
    caminho.mockReturnValue("/admin/estoque");
    render(
      <AdminLayout>
        <p />
      </AdminLayout>,
    );

    const nav = screen.getByRole("navigation", { name: "Painel do admin" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((l) => [l.textContent, l.getAttribute("href")])).toEqual([
      ["Resumo", "/admin"],
      ["Produtos", "/admin/cervejas"],
      ["Estoque", "/admin/estoque"],
      ["Pedidos", "/admin/pedidos"],
    ]);
    expect(within(nav).getByRole("link", { name: "Estoque" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(nav).getByRole("link", { name: "Resumo" })).not.toHaveAttribute("aria-current");
    expect(within(nav).getByRole("link", { name: "Produtos" })).not.toHaveAttribute("aria-current");
    expect(within(nav).getByRole("link", { name: "Pedidos" })).not.toHaveAttribute("aria-current");
  });

  it("os rótulos das abas aparecem inteiros, sem reticências, com o ícone acima do texto", () => {
    render(<AdminLayout>x</AdminLayout>);

    const nav = screen.getByRole("navigation", { name: "Painel do admin" });
    for (const rotulo of ["Resumo", "Produtos", "Estoque", "Pedidos"]) {
      const link = within(nav).getByRole("link", { name: rotulo });
      expect(link.className).toContain("flex-col");
      expect(link.className).not.toContain("flex-row");
      expect(within(link).getByText(rotulo).className).not.toContain("truncate");
    }
  });

  it("Resumo só fica ativa em /admin exato; /admin/cervejas/nova ativa Produtos", () => {
    caminho.mockReturnValue("/admin/cervejas/nova");
    render(
      <AdminLayout>
        <p />
      </AdminLayout>,
    );

    expect(screen.getByRole("link", { name: "Produtos" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Resumo" })).not.toHaveAttribute("aria-current");
  });
});

describe("layout do admin: foco depois do Tentar de novo", () => {
  it("quando o retry dá certo e o link some, o foco vai ao título da página, e não ao body", async () => {
    caminho.mockReturnValue("/admin/pedidos");
    const pagina = (comErro: boolean) => (
      <AdminLayout>
        <main>
          <h1>Pedidos</h1>
          {comErro ? (
            <a href="#tentar" data-tentar-de-novo>
              Tentar de novo
            </a>
          ) : (
            <p>Pronto.</p>
          )}
        </main>
      </AdminLayout>
    );
    const { rerender } = render(pagina(true));
    await userEvent.click(screen.getByRole("link", { name: "Tentar de novo" }));

    await act(async () => rerender(pagina(false)));

    await waitFor(() =>
      expect(screen.getByRole("heading", { level: 1, name: "Pedidos" })).toHaveFocus(),
    );
  });
});
