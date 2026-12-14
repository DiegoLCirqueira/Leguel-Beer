import { describe, expect, it } from "vitest";
import { naOrdemDosChips, rotuloDoChip } from "./ordem-dos-chips";

describe("ordem dos chips", () => {
  it("põe IPA, Malt, Frutas e Lager nessa ordem, sem mexer na lista original", () => {
    const entrada = [{ slug: "lager" }, { slug: "frutas" }, { slug: "ipa" }, { slug: "malt" }];

    expect(naOrdemDosChips(entrada).map((c) => c.slug)).toEqual(["ipa", "malt", "frutas", "lager"]);
    expect(entrada[0]?.slug).toBe("lager");
  });

  it("categoria que o design não conhece vai depois das conhecidas", () => {
    expect(naOrdemDosChips([{ slug: "stout" }, { slug: "lager" }]).map((c) => c.slug)).toEqual([
      "lager",
      "stout",
    ]);
  });

  it("o rótulo 'IPAs' da API vira 'IPA'; os outros ficam como vêm", () => {
    expect(rotuloDoChip({ slug: "ipa", nome: "IPAs" })).toBe("IPA");
    expect(rotuloDoChip({ slug: "malt", nome: "Malt" })).toBe("Malt");
  });
});
