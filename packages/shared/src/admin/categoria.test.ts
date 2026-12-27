import { describe, expect, it } from "vitest";
import {
  categoriaDoAdminSchema,
  criarCategoriaSchema,
  editarCategoriaSchema,
  listaDeCategoriasDoAdminSchema,
} from "./categoria.js";

const CATEGORIA = {
  id: "0e8e5d9c-3c55-4c64-8b1f-6e8a2f6b7a10",
  slug: "ipa",
  nome: "IPAs",
  ordem: 1,
  totalDeCervejas: 3,
  cervejasAtivas: 2,
};

describe("categoriaDoAdminSchema", () => {
  it("aceita a categoria com as duas contagens, e a lista", () => {
    expect(categoriaDoAdminSchema.parse(CATEGORIA)).toEqual(CATEGORIA);
    expect(
      listaDeCategoriasDoAdminSchema.parse({ categorias: [CATEGORIA] }).categorias,
    ).toHaveLength(1);
  });

  it.each([
    ["contagem negativa", { totalDeCervejas: -1 }],
    ["ordem negativa", { ordem: -1 }],
    ["ativas fracionadas", { cervejasAtivas: 1.5 }],
  ])("recusa %s", (_nome, mudanca) => {
    expect(categoriaDoAdminSchema.safeParse({ ...CATEGORIA, ...mudanca }).success).toBe(false);
  });
});

describe("criarCategoriaSchema", () => {
  it("aceita o nome (sem espaços nas pontas) e a ordem opcional", () => {
    expect(criarCategoriaSchema.parse({ nome: "  Cervejas Escuras " })).toEqual({
      nome: "Cervejas Escuras",
    });
    expect(criarCategoriaSchema.parse({ nome: "Sours", ordem: 4 })).toEqual({
      nome: "Sours",
      ordem: 4,
    });
  });

  it.each([
    ["nome vazio", { nome: "   " }],
    ["nome com mais de 40 caracteres", { nome: "a".repeat(41) }],
    ["nome só com símbolos, que não vira slug", { nome: "!!! ???" }],
    ["ordem negativa", { nome: "Sours", ordem: -1 }],
    ["ordem acima de 999", { nome: "Sours", ordem: 1000 }],
    ["ordem fracionada", { nome: "Sours", ordem: 1.5 }],
    ["slug no corpo (o slug nasce do nome)", { nome: "Sours", slug: "outro" }],
  ])("recusa %s", (_nome, corpo) => {
    expect(criarCategoriaSchema.safeParse(corpo).success).toBe(false);
  });
});

describe("editarCategoriaSchema", () => {
  it("aceita só o nome, só a ordem ou os dois", () => {
    expect(editarCategoriaSchema.parse({ nome: " Novo " })).toEqual({ nome: "Novo" });
    expect(editarCategoriaSchema.parse({ ordem: 0 })).toEqual({ ordem: 0 });
    expect(editarCategoriaSchema.parse({ nome: "Novo", ordem: 2 })).toEqual({
      nome: "Novo",
      ordem: 2,
    });
  });

  it.each([
    ["corpo vazio", {}],
    ["slug (estável, nunca muda)", { nome: "Novo", slug: "novo" }],
    ["nome vazio", { nome: "" }],
    ["ordem acima de 999", { ordem: 1000 }],
  ])("recusa %s", (_nome, corpo) => {
    expect(editarCategoriaSchema.safeParse(corpo).success).toBe(false);
  });
});
