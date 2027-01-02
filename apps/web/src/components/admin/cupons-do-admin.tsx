import type { AdminCoupon } from "@leguele/shared";

export function CuponsDoAdmin({ cupons }: { cupons: AdminCoupon[] }) {
  return <p>{cupons.length}</p>;
}
