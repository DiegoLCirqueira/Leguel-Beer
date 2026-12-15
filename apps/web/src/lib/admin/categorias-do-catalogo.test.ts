import { describe, expect, it, vi } from "vitest";

const { buscar } = vi.hoisted(() => ({ buscar: vi.fn() }));
vi.mock("@/lib/catalogo/buscar", () => ({ buscarCatalogo: buscar }));

import { categoriasParaOFormulario } from "./categorias-do-catalogo";

describe("categoriasParaOFormulario", () => {
  it("devolve slug e nome das categorias do catálogo; sem catálogo, lista vazia", async () => {
    buscar.mockResolvedValue({
      ok: true,
      dados: {
        itens: [],
        total: 0,
        categorias: [{ slug: "ipa", nome: "IPAs", ordem: 1, quantidade: 2 }],
      },
    });
    expect(await categoriasParaOFormulario()).toEqual([{ slug: "ipa", nome: "IPAs" }]);
    buscar.mockResolvedValue({ ok: false });
    expect(await categoriasParaOFormulario()).toEqual([]);
  });
});
