import { describe, expect, it } from "vitest";
import { mascararData } from "./mascara-data";

describe("mascararData", () => {
  it.each([
    ["", ""],
    ["1", "1"],
    ["150", "15/0"],
    ["15031992", "15/03/1992"],
    ["15/03/1992999", "15/03/1992"],
    ["ab15-03", "15/03"],
  ])("%j vira %j", (entrada, esperado) => {
    expect(mascararData(entrada)).toBe(esperado);
  });
});
