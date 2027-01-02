import { randomUUID } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { PrismaService } from "../../../common/prisma/prisma.service.js";
import { resetDatabase } from "../../../common/testing/database.js";
import type { OrderStatus } from "../../../generated/prisma/client.js";
import { PrismaOrderRepository } from "./prisma-order-repository.js";

const AGORA = new Date("2026-11-16T15:00:00.000Z");
const CODE = "LEGUELE10";

describe("PrismaOrderRepository: o cancelamento devolve o uso do cupom (banco real)", () => {
  const prisma = new PrismaService();
  const repository = new PrismaOrderRepository(prisma);
  let profileId: string;

  beforeEach(async () => {
    await resetDatabase(prisma);
    profileId = randomUUID();
    await prisma.profile.create({
      data: {
        id: profileId,
        email: "ana@leguele.test",
        nome: "Ana Souza",
        termsVersion: "2026-10-30",
        privacyVersion: "2026-10-30",
        termsAcceptedAt: AGORA,
      },
    });
    await prisma.coupon.create({
      data: {
        code: CODE,
        type: "PERCENT",
        value: 10,
        validUntil: new Date("2026-12-31"),
        usedCount: 2,
      },
    });
  });
  afterAll(() => prisma.onModuleDestroy());

  let numbers = 0;
  const addOrder = async (status: OrderStatus = "AWAITING_PAYMENT", couponCode = CODE) =>
    (
      await prisma.order.create({
        data: {
          number: `#LB${String(++numbers).padStart(6, "0")}`,
          profileId,
          status,
          paymentMethod: "PIX",
          deliveryMode: "PICKUP",
          subtotalCents: 8_000,
          shippingCents: 0,
          couponCode: couponCode || null,
          discountCents: couponCode ? 800 : 0,
          totalCents: couponCode ? 7_200 : 8_000,
          expiresAt: AGORA,
          customerName: "Ana Souza",
        },
      })
    ).id;

  const usedCount = async () =>
    (await prisma.coupon.findUniqueOrThrow({ where: { code: CODE } })).usedCount;

  it("expirar o pedido sem pagamento devolve o uso uma única vez", async () => {
    const order = await addOrder();

    await repository.cancelIfAwaitingPayment(order, "pagamento não concluído", AGORA);
    await repository.cancelIfAwaitingPayment(order, "pagamento não concluído", AGORA);

    expect(await usedCount()).toBe(1);
  });

  it.each<OrderStatus>(["AWAITING_PAYMENT", "PAID", "PREPARING"])(
    "o admin cancela um pedido em %s e o uso volta uma única vez",
    async (status) => {
      const order = await addOrder(status);

      await repository.cancelByAdmin(order, "cliente desistiu", profileId, AGORA);
      await repository.cancelByAdmin(order, "de novo", profileId, AGORA);

      expect(await usedCount()).toBe(1);
    },
  );

  it("pedido sem cupom não mexe no contador", async () => {
    const order = await addOrder("AWAITING_PAYMENT", "");

    await repository.cancelByAdmin(order, "cliente desistiu", profileId, AGORA);

    expect(await usedCount()).toBe(2);
  });
});
