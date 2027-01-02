import type { AdminCoupon, CreateCoupon } from "@leguele/shared";
export type Coupon = Omit<AdminCoupon, "situacao">;
export interface CouponRepository {
  /** null se o código já existe, inclusive em criação simultânea. */
  create(input: CreateCoupon): Promise<Coupon | null>;
  list(): Promise<Coupon[]>;
  setActive(id: string, active: boolean): Promise<Coupon | null>;
}
