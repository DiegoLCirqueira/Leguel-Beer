import { describe, expect, it } from "vitest";
import {
  configuracoesDeEntregaDoAdminSchema,
  configuracoesDeEntregaSchema,
  simulacaoDeFreteSchema,
  simularFreteSchema,
} from "./entrega.js";

const VALIDA = {
  origem: {
    cep: "57035-000",
    rua: "Rua do Sol",
    numero: "100",
    bairro: "Farol",
    cidade: "Maceió",
  },
  taxaBaseCentavos: 800,
  valorPorKmCentavos: 150,
  raioMaximoKm: 15,
  freteGratisMinimoCentavos: 15_000,
};

const ok = (extra: object) =>
  configuracoesDeEntregaSchema.safeParse({ ...VALIDA, ...extra }).success;

describe("configuracoesDeEntregaSchema", () => {
  it("aceita as configurações e a origem como endereço", () => {
    const config = configuracoesDeEntregaSchema.parse(VALIDA);

    expect(config.raioMaximoKm).toBe(15);
    expect(config.origem.cidade).toBe("Maceió");
  });

  it.each([
    ["taxaBaseCentavos", -1],
    ["taxaBaseCentavos", 10_001],
    ["valorPorKmCentavos", -1],
    ["valorPorKmCentavos", 10_001],
    ["raioMaximoKm", 0],
    ["raioMaximoKm", 101],
    ["raioMaximoKm", 1.5],
    ["freteGratisMinimoCentavos", -1],
    ["freteGratisMinimoCentavos", 1_000_001],
  ])("recusa %s = %s", (campo, valor) => {
    expect(ok({ [campo]: valor })).toBe(false);
  });

  it.each([
    ["taxaBaseCentavos", 0],
    ["taxaBaseCentavos", 10_000],
    ["valorPorKmCentavos", 10_000],
    ["raioMaximoKm", 1],
    ["raioMaximoKm", 100],
    ["freteGratisMinimoCentavos", 0],
    ["freteGratisMinimoCentavos", 1_000_000],
  ])("aceita o limite %s = %s", (campo, valor) => {
    expect(ok({ [campo]: valor })).toBe(true);
  });

  it("a origem exige CEP válido e os campos do endereço", () => {
    expect(ok({ origem: { ...VALIDA.origem, cep: "123" } })).toBe(false);
    expect(ok({ origem: { ...VALIDA.origem, rua: "" } })).toBe(false);
    expect(ok({ origem: { ...VALIDA.origem, cidade: "" } })).toBe(false);
  });

  it("campo a mais é recusado na configuração e na origem", () => {
    expect(ok({ latitude: 1 })).toBe(false);
    expect(ok({ origem: { ...VALIDA.origem, latitude: 1 } })).toBe(false);
  });

  it("rua, número, bairro e cidade têm tamanho máximo", () => {
    expect(ok({ origem: { ...VALIDA.origem, rua: "a".repeat(121) } })).toBe(false);
    expect(ok({ origem: { ...VALIDA.origem, numero: "1".repeat(21) } })).toBe(false);
    expect(ok({ origem: { ...VALIDA.origem, bairro: "a".repeat(81) } })).toBe(false);
    expect(ok({ origem: { ...VALIDA.origem, cidade: "a".repeat(81) } })).toBe(false);
    expect(ok({ origem: { ...VALIDA.origem, rua: "a".repeat(120) } })).toBe(true);
  });
});

describe("configuracoesDeEntregaDoAdminSchema", () => {
  it("aceita a origem em branco (null) enquanto o admin não a editou", () => {
    expect(configuracoesDeEntregaDoAdminSchema.safeParse({ ...VALIDA, origem: null }).success).toBe(
      true,
    );
    expect(configuracoesDeEntregaDoAdminSchema.safeParse(VALIDA).success).toBe(true);
  });

  it("mantém as faixas e recusa campo a mais", () => {
    expect(
      configuracoesDeEntregaDoAdminSchema.safeParse({ ...VALIDA, raioMaximoKm: 101 }).success,
    ).toBe(false);
    expect(configuracoesDeEntregaDoAdminSchema.safeParse({ ...VALIDA, extra: 1 }).success).toBe(
      false,
    );
  });
});

describe("simularFreteSchema", () => {
  const ENDERECO = {
    cep: "57035-000",
    rua: "Rua do Sol",
    numero: "100",
    bairro: "Farol",
    cidade: "Maceió",
  };

  it("aceita a origem como teste ou um endereço, com o subtotal", () => {
    expect(
      simularFreteSchema.safeParse({ destino: { tipo: "origem" }, subtotalCentavos: 0 }).success,
    ).toBe(true);
    expect(
      simularFreteSchema.safeParse({
        destino: { tipo: "endereco", ...ENDERECO },
        subtotalCentavos: 9_000,
      }).success,
    ).toBe(true);
  });

  it.each([
    ["subtotal negativo", { destino: { tipo: "origem" }, subtotalCentavos: -1 }],
    [
      "subtotal acima de R$ 10.000,00",
      { destino: { tipo: "origem" }, subtotalCentavos: 1_000_001 },
    ],
    ["subtotal quebrado", { destino: { tipo: "origem" }, subtotalCentavos: 10.5 }],
    ["tipo desconhecido", { destino: { tipo: "outro" }, subtotalCentavos: 0 }],
    [
      "endereço sem rua",
      { destino: { tipo: "endereco", ...ENDERECO, rua: "" }, subtotalCentavos: 0 },
    ],
    [
      "origem com campo a mais",
      { destino: { tipo: "origem", cep: "57035-000" }, subtotalCentavos: 0 },
    ],
  ])("recusa %s", (_nome, corpo) => {
    expect(simularFreteSchema.safeParse(corpo).success).toBe(false);
  });
});

describe("simulacaoDeFreteSchema", () => {
  it("na área traz distância, frete e se é grátis; fora da área, só a distância (ou null)", () => {
    expect(
      simulacaoDeFreteSchema.safeParse({
        naArea: true,
        distanciaMetros: 5200,
        freteCentavos: 1280,
        gratis: false,
      }).success,
    ).toBe(true);
    expect(simulacaoDeFreteSchema.safeParse({ naArea: false, distanciaMetros: null }).success).toBe(
      true,
    );
    expect(simulacaoDeFreteSchema.safeParse({ naArea: true, distanciaMetros: 5200 }).success).toBe(
      false,
    );
  });
});
