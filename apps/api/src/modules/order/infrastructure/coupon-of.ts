/** O cupom como o domínio o lê das colunas do pedido; vazio em pedido sem cupom. */
export function couponOf(row: { couponCode: string | null; discountCents: number }): {
  coupon?: { code: string; discountCents: number };
} {
  return row.couponCode
    ? { coupon: { code: row.couponCode, discountCents: row.discountCents } }
    : {};
}
