import { describe, expect, it } from "vitest";
import { codigoDoCupomSchema, descontoDoCupom } from "./cupom.js";

describe("codigoDoCupomSchema (LB-53)", () => {
  it("tira espaços das pontas e põe em maiúsculas", () => {
    expect(codigoDoCupomSchema.parse(" leguele10 ")).toBe("LEGUELE10");
  });

  it.each(["AB", "A".repeat(21), "VERÃO15", "VERAO 15", "VERAO-15", ""])("recusa %j", (codigo) => {
    expect(codigoDoCupomSchema.safeParse(codigo).success).toBe(false);
  });
});

describe("descontoDoCupom (LB-53)", () => {
  it("percentual incide sobre o subtotal e arredonda os centavos para baixo", () => {
    expect(descontoDoCupom({ tipo: "percentual", valor: 10 }, 10_000)).toBe(1_000);
    expect(descontoDoCupom({ tipo: "percentual", valor: 15 }, 999)).toBe(149);
  });

  it("fixo é o próprio valor, nunca maior que o subtotal", () => {
    expect(descontoDoCupom({ tipo: "fixo", valor: 1_500 }, 8_000)).toBe(1_500);
    expect(descontoDoCupom({ tipo: "fixo", valor: 1_500 }, 1_000)).toBe(1_000);
  });
});
