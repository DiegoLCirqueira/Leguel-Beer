import {
  codigoDoCupomSchema,
  descontoDoCupom,
  recusaDoCupom,
  type SituacaoDoCupom,
  type ValorDoCupom,
} from "@leguele/shared";
import { CouponRejectedError } from "./order-errors.js";

export type CouponForOrder = SituacaoDoCupom & ValorDoCupom;

export interface CouponUse {
  /** null se o código não existe. */
  coupon: CouponForOrder | null;
  /** A conta tem pedido não cancelado (nem vencido) com este cupom. */
  jaUsou: boolean;
}

export interface AppliedCoupon {
  code: string;
  discountCents: number;
}

/** Confere o cupom na compra e calcula o desconto; lança `CouponRejectedError` com o motivo. */
export async function applyCoupon(
  code: string,
  purchase: { subtotalCents: number; now: Date },
  find: (code: string) => Promise<CouponUse>,
): Promise<AppliedCoupon> {
  // Só vai ao banco o que pode ser um código; o resto é "Cupom inválido.".
  const { coupon, jaUsou } = codigoDoCupomSchema.safeParse(code).success
    ? await find(code)
    : { coupon: null, jaUsou: false };
  const refusal = recusaDoCupom(coupon, {
    subtotalCentavos: purchase.subtotalCents,
    jaUsou,
    agora: purchase.now,
  });
  if (refusal) throw new CouponRejectedError(refusal.motivo, refusal.mensagem);
  // Sem recusa, o cupom existe.
  return { code, discountCents: descontoDoCupom(coupon as CouponForOrder, purchase.subtotalCents) };
}
