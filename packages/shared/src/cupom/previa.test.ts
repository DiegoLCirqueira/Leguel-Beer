import { describe, expect, it } from "vitest";
import { previaDoCupomRequestSchema, previaDoCupomSchema } from "./previa.js";

describe("prévia do cupom", () => {
  it("o pedido da prévia leva só o código, normalizado", () => {
    expect(
      previaDoCupomRequestSchema.parse({ codigo: " leguele10 ", descontoCentavos: 999_999 }),
    ).toEqual({ codigo: "LEGUELE10" });
    expect(previaDoCupomRequestSchema.safeParse({ codigo: "  " }).success).toBe(false);
    expect(previaDoCupomRequestSchema.safeParse({}).success).toBe(false);
  });

  it("a resposta é o código, o subtotal das cervejas e o desconto", () => {
    const previa = { cupom: "LEGUELE10", subtotalCentavos: 10_000, descontoCentavos: 1_000 };

    expect(previaDoCupomSchema.parse(previa)).toEqual(previa);
    expect(previaDoCupomSchema.safeParse({ ...previa, descontoCentavos: -1 }).success).toBe(false);
  });
});
