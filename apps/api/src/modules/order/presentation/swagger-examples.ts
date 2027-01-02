import { previaDoCupomRequestSchema } from "@leguele/shared";
import type { CatalogoDeExemplos } from "../../../swagger/exemplos.js";

/** Exemplos do módulo de pedido no Swagger; os demais endpoints ainda estão pendentes. */
export const EXEMPLOS_DO_PEDIDO: CatalogoDeExemplos = {
  "POST /me/cupom": {
    corpo: { schema: previaDoCupomRequestSchema, exemplo: { codigo: "LEGUELE10" } },
  },
};
