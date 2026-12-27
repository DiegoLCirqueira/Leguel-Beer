import { beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken, criar, editar, apagar } = vi.hoisted(() => ({
  lerToken: vi.fn(),
  criar: vi.fn(),
  editar: vi.fn(),
  apagar: vi.fn(),
}));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken }));
vi.mock("@/lib/admin/categorias", () => ({
  criarCategoria: criar,
  editarCategoria: editar,
  apagarCategoria: apagar,
}));

import { apagarCategoriaAction, criarCategoriaAction, editarCategoriaAction } from "./actions";

const ID = "0f8fad5b-d9cb-469f-a165-70867728950e";

beforeEach(() => {
  lerToken.mockResolvedValue("tok");
  criar.mockReset();
  editar.mockReset();
  apagar.mockReset();
});

describe("criarCategoriaAction", () => {
  it("valida de novo no servidor e repassa nome e ordem à API com o token", async () => {
    criar.mockResolvedValue({ tipo: "ok", categoria: { id: ID } });

    const r = await criarCategoriaAction({ nome: "  Sours  ", ordem: 3 });

    expect(r).toEqual({ tipo: "ok", categoria: { id: ID } });
    expect(criar).toHaveBeenCalledWith("tok", { nome: "Sours", ordem: 3 });
  });

  it("corpo inválido (nome vazio, só símbolos, slug no corpo) não chega à API", async () => {
    expect(await criarCategoriaAction({ nome: "  " })).toEqual({ tipo: "erro" });
    expect(await criarCategoriaAction({ nome: "!!!" })).toEqual({ tipo: "erro" });
    expect(await criarCategoriaAction({ nome: "Sours", slug: "x" })).toEqual({ tipo: "erro" });
    expect(criar).not.toHaveBeenCalled();
  });

  it("sem sessão não chama a API", async () => {
    lerToken.mockResolvedValue(undefined);
    expect(await criarCategoriaAction({ nome: "Sours" })).toEqual({ tipo: "sem-sessao" });
    expect(criar).not.toHaveBeenCalled();
  });
});

describe("editarCategoriaAction", () => {
  it("repassa só o que o schema aceita (nome e/ou ordem)", async () => {
    editar.mockResolvedValue({ tipo: "ok", categoria: { id: ID } });

    await editarCategoriaAction(ID, { nome: "Novas", ordem: 2 });

    expect(editar).toHaveBeenCalledWith("tok", ID, { nome: "Novas", ordem: 2 });
  });

  it("corpo vazio ou com slug é recusado antes da API", async () => {
    expect(await editarCategoriaAction(ID, {})).toEqual({ tipo: "erro" });
    expect(await editarCategoriaAction(ID, { slug: "novo" })).toEqual({ tipo: "erro" });
    expect(editar).not.toHaveBeenCalled();
  });
});

describe("apagarCategoriaAction", () => {
  it("apaga pela API com o token; sem sessão não chama", async () => {
    apagar.mockResolvedValue({ tipo: "ok" });
    expect(await apagarCategoriaAction(ID)).toEqual({ tipo: "ok" });
    expect(apagar).toHaveBeenCalledWith("tok", ID);

    lerToken.mockResolvedValue(undefined);
    apagar.mockClear();
    expect(await apagarCategoriaAction(ID)).toEqual({ tipo: "sem-sessao" });
    expect(apagar).not.toHaveBeenCalled();
  });
});
