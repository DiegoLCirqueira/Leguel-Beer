import { z } from "zod";

/** 3 a 20 letras sem acento e números; espaços das pontas saem e minúsculas viram maiúsculas. */
export const codigoDoCupomSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{3,20}$/);

export type TipoDeCupom = "percentual" | "fixo";

/** `valor` é o percentual (1 a 90) ou os centavos do desconto fixo. */
export interface ValorDoCupom {
  readonly tipo: TipoDeCupom;
  readonly valor: number;
}

/** Desconto em centavos, só sobre o subtotal das cervejas (o frete nunca entra). */
export function descontoDoCupom(cupom: ValorDoCupom, subtotalCentavos: number): number {
  if (cupom.tipo === "percentual") return Math.floor((subtotalCentavos * cupom.valor) / 100);
  return Math.min(cupom.valor, subtotalCentavos);
}
