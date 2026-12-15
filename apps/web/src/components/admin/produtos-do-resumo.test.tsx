import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProdutosDoResumo } from "./produtos-do-resumo";

const linha = (extra = {}) => ({
  id: "id-1",
  nome: "Maré Alta",
  estilo: "IPA",
  volumeMl: 355,
  precoCentavos: 2490,
  imagemUrl: null,
  categoriaSlug: "hop",
  disponivel: 8,
  baixo: false,
  ...extra,
});

describe("ProdutosDoResumo", () => {
  it("mostra título, Ver todos, a linha com estilo, volume, preço e estoque disponível", () => {
    render(<ProdutosDoResumo linhas={[linha()]} />);

    expect(screen.getByRole("heading", { level: 2, name: "Produtos" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ver todos/ })).toHaveAttribute(
      "href",
      "/admin/cervejas",
    );
    const item = screen.getByRole("listitem");
    expect(within(item).getByText("Maré Alta")).toBeInTheDocument();
    expect(within(item).getByText("IPA • 355 ml")).toBeInTheDocument();
    expect(within(item).getByText("R$ 24,90")).toBeInTheDocument();
    expect(within(item).getByText("Estoque: 8 un")).toBeInTheDocument();
    expect(within(item).queryByText("Baixo")).toBeNull();
  });

  it("estoque baixo mostra o selo Baixo", () => {
    render(<ProdutosDoResumo linhas={[linha({ baixo: true, disponivel: 2 })]} />);

    expect(screen.getByText("Baixo")).toBeInTheDocument();
  });

  it("o − e o + levam ao ajuste já preenchido com Perda ou Entrada de 1; o centro só mostra o estoque", () => {
    render(<ProdutosDoResumo linhas={[linha()]} />);

    const grupo = screen.getByRole("group", { name: "Ajustar o estoque de Maré Alta" });
    expect(
      within(grupo).getByRole("link", { name: "Registrar perda de 1 unidade de Maré Alta" }),
    ).toHaveAttribute("href", "/admin/estoque/id-1?tipo=perda&quantidade=1");
    expect(
      within(grupo).getByRole("link", { name: "Registrar entrada de 1 unidade de Maré Alta" }),
    ).toHaveAttribute("href", "/admin/estoque/id-1?tipo=entrada&quantidade=1");
    expect(within(grupo).getByText("8")).toBeInTheDocument();
  });

  it("o menu ⋮ tem Editar, Histórico de estoque e Desativar", () => {
    render(<ProdutosDoResumo linhas={[linha()]} />);

    const menu = screen.getByRole("group", { name: "Mais ações de Maré Alta" });
    expect(within(menu).getByRole("link", { name: "Editar" })).toHaveAttribute(
      "href",
      "/admin/cervejas/id-1",
    );
    expect(within(menu).getByRole("link", { name: "Histórico de estoque" })).toHaveAttribute(
      "href",
      "/admin/estoque/id-1",
    );
    expect(within(menu).getByRole("link", { name: "Desativar" })).toHaveAttribute(
      "href",
      "/admin/cervejas/id-1",
    );
  });

  it("+ Novo produto abre o cadastro e aparece mesmo sem linhas", () => {
    render(<ProdutosDoResumo linhas={[]} />);

    expect(screen.getByRole("link", { name: /Novo produto/ })).toHaveAttribute(
      "href",
      "/admin/cervejas/nova",
    );
    expect(screen.queryByRole("listitem")).toBeNull();
  });
});
