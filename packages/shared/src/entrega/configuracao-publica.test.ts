import { describe, expect, it } from "vitest";
import { configuracaoPublicaDeEntregaSchema } from "./configuracao-publica.js";

const configuracao = {
  taxaBaseCentavos: 500,
  valorPorKmCentavos: 150,
  raioMaximoMetros: 25_000,
  freteGratisMinimoCentavos: 15_000,
};

describe("configuracaoPublicaDeEntregaSchema", () => {
  it("traz só as quatro configurações que a página Entregas mostra", () => {
    expect(configuracaoPublicaDeEntregaSchema.parse(configuracao)).toEqual(configuracao);
  });

  it("descarta a origem da cervejaria (latitude e longitude) se vier junto", () => {
    const resultado = configuracaoPublicaDeEntregaSchema.parse({
      ...configuracao,
      origem: { latitude: -9.66, longitude: -35.73 },
      originLatitude: -9.66,
    });

    expect(resultado).toEqual(configuracao);
  });

  it("recusa valor negativo, fracionado ou faltando", () => {
    for (const campo of Object.keys(configuracao)) {
      expect(
        configuracaoPublicaDeEntregaSchema.safeParse({ ...configuracao, [campo]: -1 }).success,
      ).toBe(false);
      expect(
        configuracaoPublicaDeEntregaSchema.safeParse({ ...configuracao, [campo]: 1.5 }).success,
      ).toBe(false);
    }
    expect(configuracaoPublicaDeEntregaSchema.safeParse({ taxaBaseCentavos: 500 }).success).toBe(
      false,
    );
  });
});
