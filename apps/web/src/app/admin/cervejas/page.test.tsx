import type { CervejaDoAdmin } from "@leguele/shared";
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken, listar } = vi.hoisted(() => ({ lerToken: vi.fn(), listar: vi.fn() }));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken }));
vi.mock("@/lib/admin/cervejas", () => ({ listarCervejasDoAdmin: listar }));
vi.mock("next/navigation", () => ({
  redirect: (d: string) => {
    throw new Error(`REDIRECT:${d}`);
  },
}));

import Produtos from "./page";

const cerveja = (extra: Partial<CervejaDoAdmin> = {}): CervejaDoAdmin => ({
  id: "id-1",
  slug: "mare-alta",
  nome: "Maré Alta",
  categoria: { slug: "ipa", nome: "IPAs" },
  estilo: "American IPA",
  descricao: null,
  precoCentavos: 2490,
  precoAnteriorCentavos: null,
  volumeMl: 500,
  teorAlcoolico: 6.5,
  ibu: 40,
  estoqueFisico: 28,
  estoqueMinimo: 6,
  destaque: false,
  ativa: true,
  imagemUrl: null,
  cadastradaEm: "2026-11-01T12:00:00.000Z",
  ...extra,
});
const abrir = async (busca: { busca?: string; estado?: string } = {}) =>
  render(await Produtos({ searchParams: Promise.resolve(busca) }));

describe("/admin/cervejas (Produtos)", () => {
  beforeEach(() => {
    lerToken.mockResolvedValue("tok");
    listar.mockResolvedValue({
      tipo: "ok",
      cervejas: [
        cerveja(),
        cerveja({ id: "id-2", nome: "Umbu Gose", ativa: false, precoCentavos: 1990 }),
      ],
    });
  });

  it("sem sessão leva a entrar e volta aos produtos", async () => {
    lerToken.mockResolvedValue(undefined);
    await expect(abrir()).rejects.toThrow("REDIRECT:/entrar?retorno=%2Fadmin%2Fcervejas");
  });

  it("lista nome, categoria, preço, estoque e o selo Inativa, cada uma levando à edição", async () => {
    await abrir();

    expect(screen.getByRole("heading", { level: 1, name: "Produtos" })).toBeInTheDocument();
    const itens = screen.getAllByRole("listitem");
    expect(itens).toHaveLength(2);
    expect(itens[0]).toHaveTextContent("Maré Alta");
    expect(itens[0]).toHaveTextContent("IPAs");
    expect(itens[0]).toHaveTextContent("R$ 24,90");
    expect(itens[0]).toHaveTextContent("Estoque: 28 un");
    expect(within(itens[0]!).queryByText("Inativa")).not.toBeInTheDocument();
    expect(within(itens[1]!).getByText("Inativa")).toBeInTheDocument();
    expect(within(itens[0]!).getByRole("link", { name: /Maré Alta/ })).toHaveAttribute(
      "href",
      "/admin/cervejas/id-1",
    );
  });

  it("tem o link Categorias para gerenciar as categorias (não é uma aba nova do Painel)", async () => {
    await abrir({});

    expect(screen.getByRole("link", { name: "Categorias" })).toHaveAttribute(
      "href",
      "/admin/categorias",
    );
  });

  it("tem o botão Novo produto, a busca por nome e o filtro Todas / Ativas / Inativas", async () => {
    await abrir({ estado: "ativas", busca: "maré" });

    expect(screen.getByRole("link", { name: /Novo produto/ })).toHaveAttribute(
      "href",
      "/admin/cervejas/nova",
    );
    expect(screen.getByRole("searchbox", { name: "Buscar por nome" })).toHaveValue("maré");
    expect(screen.getByRole("link", { name: "Ativas" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("link", { name: "Inativas" })).toHaveAttribute(
      "href",
      "/admin/cervejas?estado=inativas&busca=mar%C3%A9",
    );
    expect(listar).toHaveBeenLastCalledWith("tok", { busca: "maré", estado: "ativas" });
  });

  it("estado inválido na URL vira todas", async () => {
    await abrir({ estado: "qualquer" });

    expect(listar).toHaveBeenLastCalledWith("tok", { estado: "todas" });
  });

  it("lista vazia sem filtro orienta a cadastrar; com filtro oferece Limpar filtros", async () => {
    listar.mockResolvedValue({ tipo: "ok", cervejas: [] });
    const { unmount } = await abrir();
    expect(screen.getByText("Cadastre o primeiro no botão Novo produto.")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Limpar filtros" })).toBeNull();
    unmount();

    await abrir({ busca: "xyz" });
    expect(screen.getByRole("link", { name: "Limpar filtros" })).toHaveAttribute(
      "href",
      "/admin/cervejas",
    );
  });

  it("sem resultado e erro mostram os avisos", async () => {
    listar.mockResolvedValue({ tipo: "ok", cervejas: [] });
    const { unmount } = await abrir();
    expect(screen.getByText("Nenhum produto encontrado.")).toBeInTheDocument();
    unmount();

    listar.mockResolvedValue({ tipo: "erro" });
    await abrir();
    expect(screen.getByText("Não foi possível carregar os produtos.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tentar de novo" })).toHaveAttribute(
      "data-tentar-de-novo",
    );
    // O aviso é só o texto: o link de retry fica fora do role=alert.
    const alertaDaFalha = screen.getByRole("alert");
    expect(alertaDaFalha).toHaveTextContent("Não foi possível carregar");
    expect(alertaDaFalha.querySelector("a")).toBeNull();
  });
});
