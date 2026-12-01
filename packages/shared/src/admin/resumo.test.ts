import { describe, expect, it } from "vitest";
import { resumoDoAdminSchema } from "./resumo.js";

const resumo = {
  cervejasComEstoqueBaixo: 2,
  pedidosPagosAguardandoPreparo: 0,
  pedidosDeHoje: 7,
  faturamentoHoje: 123_450,
};

describe("resumoDoAdminSchema", () => {
  it("traz os alertas e os números de hoje (faturamento em centavos), sem negativos", () => {
    expect(resumoDoAdminSchema.parse(resumo)).toEqual(resumo);
    for (const campo of Object.keys(resumo)) {
      expect(resumoDoAdminSchema.safeParse({ ...resumo, [campo]: -1 }).success).toBe(false);
    }
  });

  it("recusa o faturamento fracionado e o resumo sem os números de hoje", () => {
    expect(resumoDoAdminSchema.safeParse({ ...resumo, faturamentoHoje: 10.5 }).success).toBe(false);
    const antigo: Partial<typeof resumo> = { ...resumo };
    delete antigo.pedidosDeHoje;
    delete antigo.faturamentoHoje;
    expect(resumoDoAdminSchema.safeParse(antigo).success).toBe(false);
  });
});
