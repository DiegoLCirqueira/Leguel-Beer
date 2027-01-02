import { z } from "zod";
import { formatPriceBRL } from "../format-price.js";

const FUSO_DA_LOJA = "America/Maceio";
/** "AAAA-MM-DD" do dia em Maceió. */
const diaDaLoja = new Intl.DateTimeFormat("en-CA", { timeZone: FUSO_DA_LOJA });

/** 3 a 20 letras sem acento e números; espaços das pontas saem e minúsculas viram maiúsculas. */
export const codigoDoCupomSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{3,20}$/);

/**
 * O que o cliente digitou. Um código fora do formato não é erro de entrada: a resposta é "Cupom
 * inválido.", como a de um código que não existe.
 */
export const cupomDigitadoSchema = z.string().trim().toUpperCase().min(1).max(64);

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

export interface SituacaoDoCupom {
  readonly ativo: boolean;
  /** "AAAA-MM-DD": vale até o fim desse dia em Maceió. */
  readonly validoAte: string;
  readonly minimoCentavos: number | null;
  readonly limiteDeUsos: number | null;
  readonly usos: number;
}

export interface CompraComCupom {
  readonly subtotalCentavos: number;
  /** A conta tem pedido não cancelado (nem vencido) com este cupom. */
  readonly jaUsou: boolean;
  readonly agora: Date;
}

export type MotivoDaRecusa = "invalido" | "expirado" | "ja-usado" | "esgotado" | "minimo";

/** Por que o cupom não vale nesta compra (o primeiro problema, na ordem da spec), ou `null`. */
export function recusaDoCupom(
  cupom: SituacaoDoCupom | null,
  compra: CompraComCupom,
): { readonly motivo: MotivoDaRecusa; readonly mensagem: string } | null {
  if (!cupom?.ativo) return { motivo: "invalido", mensagem: "Cupom inválido." };
  if (diaDaLoja.format(compra.agora) > cupom.validoAte) {
    return { motivo: "expirado", mensagem: "Cupom expirado." };
  }
  if (compra.jaUsou) return { motivo: "ja-usado", mensagem: "Você já usou este cupom." };
  if (cupom.limiteDeUsos !== null && cupom.usos >= cupom.limiteDeUsos) {
    return { motivo: "esgotado", mensagem: "Este cupom já esgotou." };
  }
  if (cupom.minimoCentavos !== null && compra.subtotalCentavos < cupom.minimoCentavos) {
    const minimo = formatPriceBRL(cupom.minimoCentavos);
    return { motivo: "minimo", mensagem: `Válido para compras a partir de ${minimo}.` };
  }
  return null;
}
