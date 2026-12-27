import type { CatalogoQuery, CatalogoResponse, CervejaCard } from "@leguele/shared";
import { render as renderRtl, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/catalogo" }));

import { GeladeiraProvider } from "@/components/geladeira/geladeira-provider";
import { CatalogoConteudo } from "./catalogo-conteudo";

const render = (ui: React.ReactElement) => renderRtl(ui, { wrapper: GeladeiraProvider });

const padrao: CatalogoQuery = { disponiveis: false, ordem: "relevancia" };

const cerveja = (id: string, nome: string, extra: Partial<CervejaCard> = {}): CervejaCard => ({
  id,
  slug: id,
  nome,
  estilo: "American IPA",
  categoria: { slug: "ipa", nome: "IPA", ordem: 1 },
  teorAlcoolico: 6.5,
  ibu: 65,
  volumeMl: 500,
  precoCentavos: 3200,
  destaque: false,
  quantidadeDisponivel: 5,
  esgotada: false,
  imagemUrl: null,
  cadastradaEm: "2026-10-01T10:00:00.000Z",
  ...extra,
});

const categorias = [
  { slug: "lager", nome: "Lager", ordem: 4, quantidade: 4 },
  { slug: "frutas", nome: "Frutas", ordem: 3, quantidade: 4 },
  { slug: "ipa", nome: "IPAs", ordem: 1, quantidade: 6 },
  { slug: "malt", nome: "Malt", ordem: 2, quantidade: 4 },
];

const dados = (itens: CervejaCard[]): CatalogoResponse => ({
  itens,
  total: itens.length,
  categorias,
});

describe("CatalogoConteudo", () => {
  beforeEach(() => push.mockReset());

  it("mostra chips só de texto, sem contador, na ordem Todas, IPA, Malt, Frutas, Lager, e um card por cerveja", () => {
    render(
      <CatalogoConteudo
        query={{ ...padrao, categoria: "ipa" }}
        dados={dados([cerveja("1", "Maré Alta IPA"), cerveja("2", "Porto IPA")])}
      />,
    );

    const chips = within(screen.getByRole("navigation", { name: "Categorias" })).getAllByRole(
      "button",
    );
    expect(chips.map((chip) => chip.textContent)).toEqual([
      "Todas",
      "IPA",
      "Malt",
      "Frutas",
      "Lager",
    ]);
    expect(screen.getByRole("button", { name: "IPA" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Todas" })).toHaveAttribute("aria-pressed", "false");
    expect(chips.every((chip) => chip.querySelector("svg") === null)).toBe(true);
    expect(screen.getByRole("heading", { level: 3, name: "Maré Alta IPA" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "Porto IPA" })).toBeInTheDocument();
  });

  it("conta as cervejas: '2 cervejas encontradas' e, no singular, '1 cerveja encontrada'", () => {
    const { rerender } = render(
      <CatalogoConteudo
        query={padrao}
        dados={dados([cerveja("1", "Maré Alta IPA"), cerveja("2", "Porto IPA")])}
      />,
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "2 cervejas encontradas" }),
    ).toBeInTheDocument();

    rerender(<CatalogoConteudo query={padrao} dados={dados([cerveja("1", "Maré Alta IPA")])} />);

    expect(
      screen.getByRole("heading", { level: 2, name: "1 cerveja encontrada" }),
    ).toBeInTheDocument();
  });

  it("tocar num chip põe a categoria na URL mantendo os outros filtros; Todas a tira", async () => {
    render(
      <CatalogoConteudo
        query={{ ...padrao, categoria: "ipa", teor: "6-ou-mais", ordem: "menor-preco" }}
        dados={dados([cerveja("1", "Maré Alta IPA")])}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Frutas" }));
    expect(push).toHaveBeenLastCalledWith(
      "/catalogo?categoria=frutas&teor=6-ou-mais&ordem=menor-preco",
    );
    await userEvent.click(screen.getByRole("button", { name: "Todas" }));

    expect(push).toHaveBeenLastCalledWith("/catalogo?teor=6-ou-mais&ordem=menor-preco");
  });

  it("'Ordenar por:' começa em 'Mais populares' e oferece as quatro ordens da spec", () => {
    render(<CatalogoConteudo query={padrao} dados={dados([cerveja("1", "Maré Alta IPA")])} />);

    const ordenar = screen.getByRole("combobox", { name: "Ordenar por:" });
    expect(ordenar).toHaveValue("relevancia");
    expect(
      within(ordenar)
        .getAllByRole("option")
        .map((opcao) => opcao.textContent),
    ).toEqual(["Mais populares", "Menor preço", "Maior preço", "Mais novas"]);
  });

  it("escolher uma ordem a põe na URL mantendo a categoria; 'Mais populares' a tira", async () => {
    render(
      <CatalogoConteudo
        query={{ ...padrao, categoria: "ipa" }}
        dados={dados([cerveja("1", "Maré Alta IPA")])}
      />,
    );

    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Ordenar por:" }), [
      "menor-preco",
    ]);
    expect(push).toHaveBeenLastCalledWith("/catalogo?categoria=ipa&ordem=menor-preco");
  });

  it("a ordem da URL aparece escolhida", () => {
    render(
      <CatalogoConteudo
        query={{ ...padrao, ordem: "mais-novas" }}
        dados={dados([cerveja("1", "Maré Alta IPA")])}
      />,
    );

    expect(screen.getByRole("combobox", { name: "Ordenar por:" })).toHaveValue("mais-novas");
  });

  it("não há botão Filtrar nem bottom sheet de filtros", () => {
    render(<CatalogoConteudo query={padrao} dados={dados([cerveja("1", "Maré Alta IPA")])} />);

    expect(screen.queryByRole("button", { name: /Filtrar/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("sem resultado mostra o texto da spec e Limpar filtros, que volta ao catálogo inteiro", async () => {
    render(<CatalogoConteudo query={{ ...padrao, teor: "6-ou-mais" }} dados={dados([])} />);

    expect(
      screen.getByRole("heading", { level: 2, name: "0 cervejas encontradas" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Nenhuma cerveja encontrada com esses filtros.")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Limpar filtros" })).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: "Limpar filtros" }));

    expect(push).toHaveBeenCalledWith("/catalogo");
  });

  it("busca sem resultado diz 'Nenhuma cerveja para “X”.' e Limpar busca volta com os mesmos filtros", async () => {
    render(
      <CatalogoConteudo query={{ ...padrao, busca: "xyz", categoria: "ipa" }} dados={dados([])} />,
    );

    expect(screen.getByText("Nenhuma cerveja para “xyz”.")).toBeInTheDocument();
    expect(screen.queryByText("Nenhuma cerveja encontrada com esses filtros.")).toBeNull();
    // O contador de categorias não muda com a busca: os chips seguem os de todas.
    expect(screen.getByRole("button", { name: "IPA (6)" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Limpar busca" }));

    expect(push).toHaveBeenCalledWith("/catalogo?categoria=ipa");
  });

  it("trocar a categoria ou a ordem mantém a busca na URL", async () => {
    render(
      <CatalogoConteudo
        query={{ ...padrao, busca: "maré" }}
        dados={dados([cerveja("1", "Maré Alta")])}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "IPA (6)" }));
    expect(push).toHaveBeenLastCalledWith("/catalogo?busca=mar%C3%A9&categoria=ipa");
    await userEvent.selectOptions(screen.getByLabelText("Ordenar por:"), "menor-preco");
    expect(push).toHaveBeenLastCalledWith("/catalogo?busca=mar%C3%A9&ordem=menor-preco");
  });

  it("sem busca não há Limpar busca", () => {
    render(<CatalogoConteudo query={padrao} dados={dados([])} />);

    expect(screen.queryByRole("button", { name: "Limpar busca" })).toBeNull();
  });

  it("'Limpar filtros' só aparece quando a URL traz um filtro que a tela não mostra (teor, IBU, preço ou só disponíveis)", () => {
    const itens = dados([cerveja("1", "Maré Alta IPA")]);
    const { rerender } = render(
      <CatalogoConteudo
        query={{ ...padrao, categoria: "ipa", ordem: "menor-preco" }}
        dados={itens}
      />,
    );
    expect(screen.queryByRole("button", { name: "Limpar filtros" })).not.toBeInTheDocument();

    for (const filtro of [
      { teor: "6-ou-mais" },
      { ibu: "alto" },
      { preco: "ate-25" },
      { disponiveis: true },
    ]) {
      rerender(<CatalogoConteudo query={{ ...padrao, ...filtro }} dados={itens} />);
      expect(screen.getByRole("button", { name: "Limpar filtros" })).toBeInTheDocument();
    }
  });

  it("'Adicionar' no card põe a cerveja na Geladeira e mostra o toast", async () => {
    render(<CatalogoConteudo query={padrao} dados={dados([cerveja("1", "Maré Alta IPA")])} />);

    await userEvent.click(screen.getByRole("button", { name: "Adicionar" }));

    expect(screen.getByRole("status")).toHaveTextContent("Maré Alta IPA foi para a geladeira");
  });
});
