import { z } from "zod";
import { cupomDigitadoSchema } from "./cupom.js";

/** `POST /me/cupom`: só o código; a Geladeira e os preços são os da conta, na API. */
export const previaDoCupomRequestSchema = z.object({ codigo: cupomDigitadoSchema });
export type PreviaDoCupomRequest = z.infer<typeof previaDoCupomRequestSchema>;

export const previaDoCupomSchema = z.object({
  cupom: z.string().min(1),
  subtotalCentavos: z.int().nonnegative(),
  descontoCentavos: z.int().nonnegative(),
});
export type PreviaDoCupom = z.infer<typeof previaDoCupomSchema>;
