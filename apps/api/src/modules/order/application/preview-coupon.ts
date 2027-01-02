import type { PreviaDoCupom } from "@leguele/shared";
import { applyCoupon, type CouponUse } from "../domain/apply-coupon.js";
import type { FridgeLine } from "../domain/create-order-ports.js";
import { EmptyFridgeError } from "../domain/order-errors.js";

export interface PreviewCouponDependencies {
  /** A Geladeira revalidada, sem gravar nada. */
  fridgeLines: (ownerId: string) => Promise<FridgeLine[]>;
  findCoupon: (ownerId: string, code: string, at: Date) => Promise<CouponUse>;
  now: () => Date;
}

/** O desconto que o cupom daria na Geladeira de agora. Não reserva uso: quem decide é a criação. */
export class PreviewCoupon {
  constructor(private readonly deps: PreviewCouponDependencies) {}

  async execute(ownerId: string, code: string): Promise<PreviaDoCupom> {
    const now = this.deps.now();
    const lines = await this.deps.fridgeLines(ownerId);
    if (lines.length === 0) throw new EmptyFridgeError();
    const subtotalCents = lines.reduce((sum, line) => sum + line.priceCents * line.quantity, 0);
    const { discountCents } = await applyCoupon(code, { subtotalCents, now }, (valid) =>
      this.deps.findCoupon(ownerId, valid, now),
    );
    return { cupom: code, subtotalCentavos: subtotalCents, descontoCentavos: discountCents };
  }
}
