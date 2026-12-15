import { z } from "zod";
import { cepSchema } from "../endereco/cep.js";

const texto = (maximo: number) => z.string().trim().min(1).max(maximo);

/**
 * Configurações de entrega editadas pelo admin. A origem vai como endereço: a API calcula as
 * coordenadas pelo serviço de mapas. Valores em centavos e raio em km inteiros (a API grava em metros).
 */
export const configuracoesDeEntregaSchema = z.strictObject({
  origem: z.strictObject({
    cep: cepSchema,
    rua: texto(120),
    numero: texto(20),
    bairro: texto(80),
    cidade: texto(80),
  }),
  taxaBaseCentavos: z.int().min(0).max(10_000),
  valorPorKmCentavos: z.int().min(0).max(10_000),
  raioMaximoKm: z.int().min(1).max(100),
  freteGratisMinimoCentavos: z.int().min(0).max(1_000_000),
});

export type ConfiguracoesDeEntrega = z.infer<typeof configuracoesDeEntregaSchema>;

/** O endereço da origem, como o formulário o edita. */
const origemSchema = configuracoesDeEntregaSchema.shape.origem;

/**
 * O que o admin lê: as mesmas configurações, mas a origem pode vir `null` enquanto ele ainda não
 * a editou (o valor inicial do seed só tem coordenadas, sem endereço).
 */
export const configuracoesDeEntregaDoAdminSchema = configuracoesDeEntregaSchema.extend({
  origem: origemSchema.nullable(),
});

export type ConfiguracoesDeEntregaDoAdmin = z.infer<typeof configuracoesDeEntregaDoAdminSchema>;

/** Subtotal máximo do simulador: o mesmo teto do frete grátis. */
const SUBTOTAL_MAXIMO_CENTAVOS = 1_000_000;

/** Simulador: o destino é a origem (teste) ou um endereço, e um subtotal. Nada é gravado. */
export const simularFreteSchema = z.strictObject({
  destino: z.discriminatedUnion("tipo", [
    z.strictObject({ tipo: z.literal("origem") }),
    z.strictObject({ tipo: z.literal("endereco"), ...origemSchema.shape }),
  ]),
  subtotalCentavos: z.int().min(0).max(SUBTOTAL_MAXIMO_CENTAVOS),
});

export type SimularFrete = z.infer<typeof simularFreteSchema>;

/** Resultado do simulador, com as configurações salvas. A distância é de rota, em metros. */
export const simulacaoDeFreteSchema = z.discriminatedUnion("naArea", [
  z.strictObject({
    naArea: z.literal(true),
    distanciaMetros: z.int().min(0),
    freteCentavos: z.int().min(0),
    gratis: z.boolean(),
  }),
  z.strictObject({ naArea: z.literal(false), distanciaMetros: z.int().min(0).nullable() }),
]);

export type SimulacaoDeFrete = z.infer<typeof simulacaoDeFreteSchema>;
