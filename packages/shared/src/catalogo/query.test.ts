import { describe, expect, it } from "vitest";
import { catalogoQuerySchema } from "./query.js";

describe("catalogoQuerySchema", () => {
  it("sem parâmetros abre o catálogo por relevância e com todas as cervejas", () => {
    expect(catalogoQuerySchema.parse({})).toEqual({ ordem: "relevancia", disponiveis: false });
  });

  it("lê os filtros e a ordenação como chegam na URL, em texto", () => {
    const resultado = catalogoQuerySchema.safeParse({
      categoria: "ipa",
      teor: "4-5-a-6",
      ibu: "20-a-40",
      preco: "25-a-30",
      disponiveis: "true",
      ordem: "menor-preco",
    });

    expect(resultado.data).toEqual({
      categoria: "ipa",
      teor: "4-5-a-6",
      ibu: "20-a-40",
      preco: "25-a-30",
      disponiveis: true,
      ordem: "menor-preco",
    });
  });

  it("ignora valor inválido em vez de rejeitar, e mantém os valores válidos", () => {
    const resultado = catalogoQuerySchema.safeParse({
      categoria: "IPA com espaço",
      teor: "faixa-que-nao-existe",
      ibu: ["20-a-40", "40-ou-mais"],
      preco: "25-a-30",
      disponiveis: "talvez",
      ordem: "mais-vendidos",
    });

    expect(resultado.data).toEqual({ preco: "25-a-30", disponiveis: false, ordem: "relevancia" });
  });

  it("trata disponiveis diferente de true ou false, como TRUE, como inválido", () => {
    expect(catalogoQuerySchema.parse({ disponiveis: "true" }).disponiveis).toBe(true);
    expect(catalogoQuerySchema.parse({ disponiveis: "TRUE" }).disponiveis).toBe(false);
    expect(catalogoQuerySchema.parse({ disponiveis: "1" }).disponiveis).toBe(false);
  });

  it("aceita categoria com hífen no slug", () => {
    expect(catalogoQuerySchema.parse({ categoria: "malt-especial" }).categoria).toBe(
      "malt-especial",
    );
  });

  it("lê a busca sem espaços nas pontas, de 2 a 60 letras", () => {
    expect(catalogoQuerySchema.parse({ busca: "  Maré alta " }).busca).toBe("Maré alta");
    expect(catalogoQuerySchema.parse({ busca: "ab" }).busca).toBe("ab");
    expect(catalogoQuerySchema.parse({ busca: "a".repeat(60) }).busca).toBe("a".repeat(60));
  });

  it.each([
    ["curta demais", "a"],
    ["só espaços", "    "],
    ["longa demais", "a".repeat(61)],
    ["repetida na URL", ["ipa", "sour"]],
    ["número", 42],
  ])("ignora a busca %s em vez de rejeitar, e o resto do catálogo segue", (_nome, busca) => {
    const resultado = catalogoQuerySchema.safeParse({ busca, categoria: "ipa" });

    expect(resultado.success).toBe(true);
    expect(resultado.data?.busca).toBeUndefined();
    expect(resultado.data?.categoria).toBe("ipa");
  });
});
