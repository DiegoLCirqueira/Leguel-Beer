import type { CatalogoResponse } from "@leguele/shared";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const buscar = vi.hoisted(() => vi.fn());
vi.mock("@/lib/catalogo/buscar", () => ({ buscarCatalogo: buscar }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

import Catalogo, { generateMetadata } from "./page";

const dados: CatalogoResponse = {
  itens: [],
  total: 0,
  categorias: [{ slug: "ipa", nome: "IPAs", ordem: 1, quantidade: 6 }],
};

const abrir = async (busca: Record<string, string | string[] | undefined> = {}) =>
  render(await Catalogo({ searchParams: Promise.resolve(busca) }));

const expectRetryMarcado = () => {
  expect(screen.getByRole("link", { name: "Tentar de novo" })).toHaveAttribute(
    "data-tentar-de-novo",
  );
  // O aviso é só o texto: o retry fica fora do role=alert.
  expect(screen.getByRole("alert").querySelector("a")).toBeNull();
};

describe("/catalogo", () => {
  beforeEach(() => buscar.mockReset());

  it("lê os filtros da URL, ignora o que for inválido e mostra o título Nosso Catálogo e os chips", async () => {
    buscar.mockResolvedValue({ ok: true, dados });

    await abrir({ teor: "6-ou-mais", ordem: "inventada", categoria: ["ipa", "frutas"] });

    expect(buscar).toHaveBeenCalledWith({
      teor: "6-ou-mais",
      disponiveis: false,
      ordem: "relevancia",
    });
    expect(screen.getByRole("heading", { level: 1, name: "Nosso Catálogo" })).toBeInTheDocument();
    expect(screen.getByText("Cervejas artesanais, para todos os gostos.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Filtrar/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "IPA" })).toBeInTheDocument();
  });

  it("o banner do catálogo fica entre o cabeçalho e a busca, antes dos filtros e da lista", async () => {
    buscar.mockResolvedValue({ ok: true, dados });

    const { container } = await abrir({});

    const titulo = screen.getByRole("heading", { level: 1, name: "Nosso Catálogo" });
    const banner = container.querySelector('img[src*="banner-catalogo"]');
    const busca = screen.getByRole("search");
    const chips = screen.getByRole("button", { name: "IPA" });
    const depois = Node.DOCUMENT_POSITION_FOLLOWING;
    expect(banner).not.toBeNull();
    expect(titulo.compareDocumentPosition(banner!) & depois).toBeTruthy();
    expect(banner!.compareDocumentPosition(busca) & depois).toBeTruthy();
    expect(banner!.compareDocumentPosition(chips) & depois).toBeTruthy();
  });

  it("categoria que não existe é ignorada: uma só busca, Todas marcada e sem Limpar filtros", async () => {
    buscar.mockResolvedValue({ ok: true, dados });

    await abrir({ categoria: "nao-existe" });

    expect(buscar).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Todas" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "IPA" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByRole("button", { name: "Limpar filtros" })).not.toBeInTheDocument();
  });

  it("categoria que existe continua marcada", async () => {
    buscar.mockResolvedValue({ ok: true, dados });

    await abrir({ categoria: "ipa" });

    expect(screen.getByRole("button", { name: "IPA" })).toHaveAttribute("aria-pressed", "true");
  });

  it("se a API responde 429 diz que são muitas tentativas, com Tentar de novo", async () => {
    buscar.mockResolvedValue({ ok: false, limite: true });

    await abrir({});

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Muitas tentativas. Aguarde um minuto e tente de novo.",
    );
    expectRetryMarcado();
    expect(screen.getByRole("link", { name: "Tentar de novo" })).toHaveAttribute(
      "href",
      "/catalogo",
    );
    expect(screen.getByRole("alert").querySelector("a")).toBeNull();
  });

  it("se a API falha mostra o erro com Tentar de novo na mesma URL, sem lançar", async () => {
    buscar.mockResolvedValue({ ok: false });

    await abrir({ categoria: "ipa" });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Não foi possível carregar o catálogo agora.",
    );
    expectRetryMarcado();
    expect(screen.getByRole("link", { name: "Tentar de novo" })).toHaveAttribute(
      "href",
      "/catalogo?categoria=ipa",
    );
    expect(screen.getByRole("alert").querySelector("a")).toBeNull();
  });

  it("passa a busca à API, mostra o campo com o termo e não tem aviso", async () => {
    buscar.mockResolvedValue({ ok: true, dados });

    await abrir({ busca: "  maré  " });

    expect(buscar).toHaveBeenCalledWith({ busca: "maré", disponiveis: false, ordem: "relevancia" });
    expect(screen.getByRole("searchbox", { name: "Buscar cerveja" })).toHaveValue("maré");
    expect(screen.queryByText("Digite ao menos 2 letras")).toBeNull();
  });

  it("uma letra: a API recebe o catálogo sem busca e o campo avisa", async () => {
    buscar.mockResolvedValue({ ok: true, dados });

    await abrir({ busca: "a" });

    expect(buscar).toHaveBeenCalledWith({ disponiveis: false, ordem: "relevancia" });
    expect(screen.getByRole("searchbox", { name: "Buscar cerveja" })).toHaveValue("a");
    expect(screen.getByText("Digite ao menos 2 letras")).toBeInTheDocument();
  });

  it("o campo de busca continua na tela quando a API falha, e Tentar de novo leva a busca", async () => {
    buscar.mockResolvedValue({ ok: false });

    await abrir({ busca: "ipa" });

    expect(screen.getByRole("searchbox", { name: "Buscar cerveja" })).toHaveValue("ipa");
    expect(screen.getByRole("link", { name: "Tentar de novo" })).toHaveAttribute(
      "href",
      "/catalogo?busca=ipa",
    );
  });

  it("página com busca não é indexada; sem busca, é", async () => {
    const comBusca = await generateMetadata({ searchParams: Promise.resolve({ busca: "ipa" }) });
    const semBusca = await generateMetadata({ searchParams: Promise.resolve({}) });

    expect(comBusca.robots).toEqual({ index: false });
    expect(semBusca.robots).toBeUndefined();
  });
});
