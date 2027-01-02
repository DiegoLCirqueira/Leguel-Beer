import type { AdminCoupon, CreateCoupon } from "@leguele/shared";
import { ValidationError } from "../../../common/errors/validation-error.js";
import type { CouponRepository, Coupon } from "../domain/coupon-repository.js";

const storeDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Maceio",
  dateStyle: "short",
});
function describeCoupon(coupon: Coupon, now: Date): AdminCoupon {
  const today = storeDate.format(now);
  const situacao = !coupon.ativo
    ? "desativado"
    : today > coupon.validoAte
      ? "expirado"
      : coupon.limiteDeUsos !== null && coupon.usos >= coupon.limiteDeUsos
        ? "esgotado"
        : "ativo";
  return { ...coupon, situacao };
}

export class AdminCoupons {
  constructor(
    private readonly repo: CouponRepository,
    private readonly now: () => Date,
  ) {}
  async create(input: CreateCoupon): Promise<AdminCoupon> {
    const coupon = await this.repo.create(input);
    if (!coupon) throw new ValidationError([{ field: "codigo", message: "Código já em uso." }]);
    return describeCoupon(coupon, this.now());
  }
  async list(): Promise<AdminCoupon[]> {
    const now = this.now();
    return (await this.repo.list()).map((coupon) => describeCoupon(coupon, now));
  }
  async setActive(id: string, active: boolean): Promise<AdminCoupon | null> {
    const coupon = await this.repo.setActive(id, active);
    return coupon ? describeCoupon(coupon, this.now()) : null;
  }
}
