import { z } from "zod";
import { cervejaCardSchema } from "./cerveja-card.js";
import { calcularDesconto } from "./desconto.js";

/** O card mais os dados da página de produto. `safeExtend` mantém a regra de `esgotada` do card. */
export const cervejaDetalheSchema = cervejaCardSchema
  .safeExtend({
    /** Texto do cartão "Notas de Sabor"; nulo some o cartão. */
    notasDeSabor: z.string().min(1).max(160).nullable().optional(),
    /** Textos das abas "Ingredientes" e "Harmonização" (LB-43); nulo ou ausente some a aba. */
    ingredientes: z.string().min(1).max(500).nullable().optional(),
    harmonizacao: z.string().min(1).max(500).nullable().optional(),
    precoAnteriorCentavos: z.int().nonnegative().nullable(),
    descontoPercentual: z.int().min(1).max(100).nullable(),
  })
  .refine(
    (cerveja) =>
      cerveja.descontoPercentual ===
      calcularDesconto(cerveja.precoAnteriorCentavos, cerveja.precoCentavos),
    {
      path: ["descontoPercentual"],
      message: "O desconto deve ser calculado a partir do preço anterior e do preço atual.",
    },
  );

export type CervejaDetalhe = z.infer<typeof cervejaDetalheSchema>;
