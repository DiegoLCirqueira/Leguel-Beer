import type { PrismaService } from "../../../common/prisma/prisma.service.js";
import type { Prisma } from "../../../generated/prisma/client.js";
import type { CouponUse } from "../domain/apply-coupon.js";

/** O cupom e se a conta já o usou, como estão no banco em `at`. Serve à prévia e à criação. */
export async function readCouponUse(
  client: PrismaService | Prisma.TransactionClient,
  ownerId: string,
  code: string,
  at: Date,
): Promise<CouponUse> {
  const row = await client.coupon.findUnique({ where: { code } });
  if (!row) return { coupon: null, jaUsou: false };
  // Aguardando pagamento já vencido não conta, mesmo que ainda não tenha sido cancelado.
  const used = await client.order.findFirst({
    where: {
      profileId: ownerId,
      couponCode: code,
      status: { not: "CANCELLED" },
      NOT: { status: "AWAITING_PAYMENT", expiresAt: { lte: at } },
    },
    select: { id: true },
  });
  return {
    coupon: {
      tipo: row.type === "PERCENT" ? "percentual" : "fixo",
      valor: row.value,
      validoAte: row.validUntil.toISOString().slice(0, 10),
      minimoCentavos: row.minSubtotalCents,
      limiteDeUsos: row.maxUses,
      usos: row.usedCount,
      ativo: row.active,
    },
    jaUsou: used !== null,
  };
}
