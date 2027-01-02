import { describe, expect, it } from "vitest";
import { createCouponSchema } from "./coupon.js";

describe("Criação de cupom", () => {
  const input = { codigo: " verao15 ", tipo: "percentual", valor: 15, validoAte: "2030-02-28" };
  it("normaliza o código e protege os limites do desconto", () => {
    expect(createCouponSchema.parse(input)).toEqual({ ...input, codigo: "VERAO15" });
    for (const valor of [0, 1.5, 91]) {
      expect(createCouponSchema.safeParse({ ...input, valor }).success).toBe(false);
    }
    const fixed = { ...input, tipo: "fixo", valor: 500 };
    for (const minimoCentavos of [undefined, null, 499, 500]) {
      expect(createCouponSchema.safeParse({ ...fixed, minimoCentavos }).success).toBe(false);
    }
    expect(createCouponSchema.safeParse({ ...fixed, minimoCentavos: 501 }).success).toBe(true);
    for (const invalid of [
      { validoAte: "2030-02-29" },
      { limiteDeUsos: 0 },
      { usos: 1 },
      { minimoCentavos: 2147483648 },
    ]) {
      expect(createCouponSchema.safeParse({ ...input, ...invalid }).success).toBe(false);
    }
  });
});
