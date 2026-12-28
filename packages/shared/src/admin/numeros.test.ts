import { describe, expect, it } from "vitest";
import { consultaDeNumerosSchema, numerosDoAdminSchema } from "./numeros.js";

describe("consultaDeNumerosSchema (LB-78)", () => {
  it("aceita 7 e 30 e vale 7 sem dias", () => {
    expect(consultaDeNumerosSchema.parse({})).toEqual({ dias: 7 });
    expect(consultaDeNumerosSchema.parse({ dias: "7" })).toEqual({ dias: 7 });
    expect(consultaDeNumerosSchema.parse({ dias: "30" })).toEqual({ dias: 30 });
  });

  it.each(["1", "31", "", "abc", ["7", "30"]])("recusa dias=%s", (dias) => {
    expect(consultaDeNumerosSchema.safeParse({ dias }).success).toBe(false);
  });
});

describe("numerosDoAdminSchema (LB-78)", () => {
  it("não deixa passar valor em dinheiro nem dado do cliente", () => {
    const lido = numerosDoAdminSchema.parse({
      dias: 7,
      totalDePedidos: 1,
      porStatus: [{ status: "pago", quantidade: 1, total: 900 }],
      maisPedidas: [{ cervejaId: "c1", nome: "Maré Alta", unidades: 9, precoCentavos: 900 }],
      faturamento: 900,
    });

    expect(JSON.stringify(lido)).not.toContain("900");
  });
});
