import { describe, expect, it } from "vitest";
import { CATEGORIES, makeBeer } from "../testing/beers.js";
import { filterBeers } from "./catalog-filter.js";

const names = (beers: readonly { name: string }[]) => beers.map((beer) => beer.name);

describe("filterBeers", () => {
  it("sem filtros devolve todas, na mesma ordem", () => {
    const todas = [makeBeer({ name: "A" }), makeBeer({ name: "B" })];

    expect(names(filterBeers(todas, {}))).toEqual(["A", "B"]);
  });

  it("filtra por uma categoria", () => {
    const ipa = makeBeer({ name: "IPA", category: CATEGORIES.ipa });
    const lager = makeBeer({ name: "Lager", category: CATEGORIES.lager });

    expect(names(filterBeers([ipa, lager], { categorySlug: "ipa" }))).toEqual(["IPA"]);
  });

  it("filtra por faixa de teor: o limite inferior entra e o superior não", () => {
    const abaixo = makeBeer({ name: "4,4", abv: 4.4 });
    const noLimiteInferior = makeBeer({ name: "4,5", abv: 4.5 });
    const dentro = makeBeer({ name: "5,9", abv: 5.9 });
    const noLimiteSuperior = makeBeer({ name: "6", abv: 6 });

    const resultado = filterBeers([abaixo, noLimiteInferior, dentro, noLimiteSuperior], {
      abv: { min: 4.5, max: 6 },
    });

    expect(names(resultado)).toEqual(["4,5", "5,9"]);
  });

  it("filtra por faixa de IBU: o limite inferior entra e o superior não", () => {
    const abaixo = makeBeer({ name: "19", ibu: 19 });
    const noLimiteInferior = makeBeer({ name: "20", ibu: 20 });
    const noLimiteSuperior = makeBeer({ name: "40", ibu: 40 });

    const resultado = filterBeers([abaixo, noLimiteInferior, noLimiteSuperior], {
      ibu: { min: 20, max: 40 },
    });

    expect(names(resultado)).toEqual(["20"]);
  });

  it("filtra por faixa de preço em centavos: o limite inferior entra e o superior não", () => {
    const barata = makeBeer({ name: "24,99", priceCents: 2499 });
    const noLimiteInferior = makeBeer({ name: "25", priceCents: 2500 });
    const noLimiteSuperior = makeBeer({ name: "30", priceCents: 3000 });

    const resultado = filterBeers([barata, noLimiteInferior, noLimiteSuperior], {
      priceCents: { min: 2500, max: 3000 },
    });

    expect(names(resultado)).toEqual(["25"]);
  });

  it("só disponíveis esconde as esgotadas; desligado, elas ficam", () => {
    const disponivel = makeBeer({ name: "Disponível", stock: 3 });
    const esgotada = makeBeer({ name: "Esgotada", stock: 0 });

    expect(names(filterBeers([disponivel, esgotada], { onlyAvailable: true }))).toEqual([
      "Disponível",
    ]);
    expect(names(filterBeers([disponivel, esgotada], { onlyAvailable: false }))).toEqual([
      "Disponível",
      "Esgotada",
    ]);
  });

  describe("busca por texto", () => {
    const mare = makeBeer({
      name: "Maré Alta",
      style: "American IPA",
      category: CATEGORIES.ipa,
      description: "Uma IPA lupulada do litoral",
      tastingNotes: "Cítrico, maracujá e resina",
    });
    const brisa = makeBeer({
      name: "Brisa Leve",
      style: "Witbier",
      category: CATEGORIES.frutas,
      description: null,
      tastingNotes: null,
    });

    it("não diferencia maiúscula nem acento, nos dois sentidos", () => {
      expect(names(filterBeers([mare, brisa], { search: "MARE" }))).toEqual(["Maré Alta"]);
      expect(names(filterBeers([mare, brisa], { search: "maré" }))).toEqual(["Maré Alta"]);
      expect(names(filterBeers([mare, brisa], { search: "CITRICO" }))).toEqual(["Maré Alta"]);
    });

    it.each([
      ["o nome", "brisa"],
      ["o estilo", "witbier"],
      ["o nome da categoria", "frutas"],
    ])("acha pelo texto de %s", (_campo, search) => {
      expect(names(filterBeers([mare, brisa], { search }))).toEqual(["Brisa Leve"]);
    });

    it.each([
      ["a descrição", "litoral"],
      ["as notas de sabor", "maracuja"],
    ])("acha por %s, e a cerveja sem esses textos não quebra a busca", (_campo, search) => {
      expect(names(filterBeers([mare, brisa], { search }))).toEqual(["Maré Alta"]);
    });

    it("exige todas as palavras (E), em qualquer ordem e em campos diferentes", () => {
      expect(names(filterBeers([mare, brisa], { search: "ipa citrico" }))).toEqual(["Maré Alta"]);
      expect(names(filterBeers([mare, brisa], { search: "resina alta" }))).toEqual(["Maré Alta"]);
      expect(filterBeers([mare, brisa], { search: "ipa witbier" })).toEqual([]);
    });

    it("trata %, _, \\ e parênteses como texto comum, nunca como curinga ou padrão", () => {
      const cem = makeBeer({ name: "100% Malte" });
      const sublinhado = makeBeer({ name: "Pale_Ale" });

      expect(names(filterBeers([mare, cem, sublinhado], { search: "100%" }))).toEqual([
        "100% Malte",
      ]);
      expect(names(filterBeers([mare, cem, sublinhado], { search: "%" }))).toEqual(["100% Malte"]);
      expect(names(filterBeers([mare, cem, sublinhado], { search: "_" }))).toEqual(["Pale_Ale"]);
      expect(filterBeers([mare, cem, sublinhado], { search: "(" })).toEqual([]);
      expect(filterBeers([mare, cem, sublinhado], { search: ".*" })).toEqual([]);
    });

    it("sem resultado devolve vazio, e sem busca (ou só espaços) não filtra", () => {
      expect(filterBeers([mare, brisa], { search: "xyz" })).toEqual([]);
      expect(filterBeers([mare, brisa], { search: "   " })).toHaveLength(2);
      expect(filterBeers([mare, brisa], {})).toHaveLength(2);
    });

    it("combina com categoria e só disponíveis", () => {
      const esgotada = makeBeer({ name: "Maré Baixa", category: CATEGORIES.ipa, stock: 0 });
      const lager = makeBeer({ name: "Maré Lager", category: CATEGORIES.lager });
      const todas = [mare, esgotada, lager, brisa];

      expect(names(filterBeers(todas, { search: "mare", categorySlug: "ipa" }))).toEqual([
        "Maré Alta",
        "Maré Baixa",
      ]);
      expect(
        names(filterBeers(todas, { search: "mare", categorySlug: "ipa", onlyAvailable: true })),
      ).toEqual(["Maré Alta"]);
    });
  });
});
