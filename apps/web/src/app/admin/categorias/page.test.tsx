import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken, buscar } = vi.hoisted(() => ({ lerToken: vi.fn(), buscar: vi.fn() }));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken }));
vi.mock("@/lib/admin/categorias", () => ({ buscarCategorias: buscar }));
vi.mock("./actions", () => ({
  criarCategoriaAction: vi.fn(),
  editarCategoriaAction: vi.fn(),
  apagarCategoriaAction: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  redirect: (d: string) => {
    throw new Error(`REDIRECT:${d}`);
  },
  useRouter: () => ({ refresh: vi.fn() }),
}));

import Categorias from "./page";

const categorias = [
  {
    id: "0f8fad5b-d9cb-469f-a165-70867728950e",
    slug: "ipa",
    nome: "IPAs",
    ordem: 1,
    totalDeCervejas: 3,
    cervejasAtivas: 2,
  },
];
const abrir = async () => render(await Categorias());

beforeEach(() => {
  lerToken.mockResolvedValue("tok");
  buscar.mockResolvedValue({ tipo: "ok", categorias });
});

describe("/admin/categorias", () => {
  it("sem sessão, ou com a API respondendo 401, leva a entrar e volta às categorias", async () => {
    lerToken.mockResolvedValue(undefined);
    await expect(abrir()).rejects.toThrow("REDIRECT:/entrar?retorno=%2Fadmin%2Fcategorias");

    lerToken.mockResolvedValue("tok");
    buscar.mockResolvedValue({ tipo: "sem-sessao" });
    await expect(abrir()).rejects.toThrow("REDIRECT:/entrar?retorno=%2Fadmin%2Fcategorias");
  });

  it("mostra o título, a volta para Produtos e a tela com as categorias", async () => {
    await abrir();

    expect(screen.getByRole("heading", { level: 1, name: "Categorias" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Produtos/ })).toHaveAttribute(
      "href",
      "/admin/cervejas",
    );
    expect(screen.getByRole("listitem", { name: "IPAs" })).toBeInTheDocument();
    expect(buscar).toHaveBeenCalledWith("tok");
  });

  it("falha da API: texto em role=alert e 'Tentar de novo' marcado, fora do alert", async () => {
    buscar.mockResolvedValue({ tipo: "erro" });
    await abrir();

    const alerta = screen.getByRole("alert");
    expect(alerta).toHaveTextContent("Não foi possível carregar as categorias.");
    const tentar = screen.getByRole("link", { name: "Tentar de novo" });
    expect(tentar).toHaveAttribute("href", "/admin/categorias");
    expect(tentar).toHaveAttribute("data-tentar-de-novo");
    expect(alerta).not.toContainElement(tentar);
  });
});
