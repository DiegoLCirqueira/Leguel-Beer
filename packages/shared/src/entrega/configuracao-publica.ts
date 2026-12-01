import { z } from "zod";

/**
 * O que a página Entregas mostra das configurações de entrega: só as quatro regras de frete. A origem
 * da cervejaria (latitude e longitude) nunca sai da API; campo extra é descartado.
 */
export const configuracaoPublicaDeEntregaSchema = z.object({
  taxaBaseCentavos: z.int().nonnegative(),
  valorPorKmCentavos: z.int().nonnegative(),
  raioMaximoMetros: z.int().nonnegative(),
  freteGratisMinimoCentavos: z.int().nonnegative(),
});

export type ConfiguracaoPublicaDeEntrega = z.infer<typeof configuracaoPublicaDeEntregaSchema>;
