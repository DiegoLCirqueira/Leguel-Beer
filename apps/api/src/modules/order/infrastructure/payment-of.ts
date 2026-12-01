/** A forma de pagamento como o domínio a lê das colunas do pedido. */
export function paymentOf(row: {
  paymentMethod: "PIX" | "CARD" | "BOLETO";
  installments: number | null;
}): { tipo: "pix" } | { tipo: "boleto" } | { tipo: "cartao"; parcelas: number } {
  if (row.paymentMethod === "CARD") return { tipo: "cartao", parcelas: row.installments ?? 1 };
  return row.paymentMethod === "BOLETO" ? { tipo: "boleto" } : { tipo: "pix" };
}
