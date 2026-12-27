import { describe, expect, it, vi } from "vitest";

const { buscar } = vi.hoisted(() => ({ buscar: vi.fn() }));
vi.mock("@/lib/admin/categorias", () => ({ buscarCategorias: buscar }));

import { categoriasParaOFormulario } from "./categorias-do-catalogo";

const cat = (slug: string, nome: string, total = 0) => ({
  id: slug,
  slug,
  nome,
  ordem: 1,
  totalDeCervejas: total,
  cervejasAtivas: total,
});

describe("categoriasParaOFormulario", () => {
  it("lê as categorias do admin com o token, inclusive as vazias (recém-criadas)", async () => {
    buscar.mockResolvedValue({
      tipo: "ok",
      categorias: [cat("ipa", "IPAs", 2), cat("sour", "Sours", 0)],
    });

    expect(await categoriasParaOFormulario("tok")).toEqual([
      { slug: "ipa", nome: "IPAs" },
      { slug: "sour", nome: "Sours" },
    ]);
    expect(buscar).toHaveBeenCalledWith("tok");
  });

  it("sem a lista (erro ou sem sessão), devolve lista vazia", async () => {
    buscar.mockResolvedValue({ tipo: "erro" });
    expect(await categoriasParaOFormulario("tok")).toEqual([]);
    buscar.mockResolvedValue({ tipo: "sem-sessao" });
    expect(await categoriasParaOFormulario("tok")).toEqual([]);
  });
});
