import { describe, expect, it } from "vitest";
import { centavosParaCampo, reaisParaCentavos } from "./reais";

describe("reaisParaCentavos", () => {
  it.each([
    ["24,90", 2490],
    ["24.90", 2490],
    ["R$ 24,90", 2490],
    ["1.234,50", 123450],
    ["R$ 1.234,50", 123450],
    ["3,34", 334],
    ["1.234", 123400],
    ["1.500", 150000],
    ["1.234.567", 123456700],
    ["25", 2500],
    ["0,5", 50],
  ])("%s vira %i centavos", (texto, centavos) => {
    expect(reaisParaCentavos(texto)).toBe(centavos);
  });

  it.each(["", "abc", "-5", "1,234", "1,2,3"])("%j não é um valor válido", (texto) => {
    expect(reaisParaCentavos(texto)).toBeUndefined();
  });
});

describe("centavosParaCampo", () => {
  it("escreve em reais com vírgula", () => {
    expect(centavosParaCampo(2490)).toBe("24,90");
    expect(centavosParaCampo(2500)).toBe("25,00");
  });
});
