import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { PrismaService } from "../../../common/prisma/prisma.service.js";
import { resetDatabase } from "../../../common/testing/database.js";
import { ADMIN_ADVANCES } from "../domain/order-status-machine.js";
import { PrismaOrderRepository } from "./prisma-order-repository.js";

const NOW = new Date("2026-12-01T10:10:00.000Z");
const EXPIRES_AT = new Date("2026-12-01T10:30:00.000Z");

type Status = "AWAITING_PAYMENT" | "PAID" | "PREPARING" | "OUT_FOR_DELIVERY" | "DELIVERED";

describe("PrismaOrderRepository, ações do admin (banco real)", () => {
  const prisma = new PrismaService();
  const orders = new PrismaOrderRepository(prisma);
  let customerId: string;
  let adminId: string;
  let beerId: string;
  let seq = 0;

  beforeEach(async () => {
    await resetDatabase(prisma);
    seq = 0;
    customerId = (
      await prisma.profile.create({ data: { id: crypto.randomUUID(), email: "a@x.test" } })
    ).id;
    adminId = (
      await prisma.profile.create({ data: { id: crypto.randomUUID(), email: "adm@x.test" } })
    ).id;
    const category = await prisma.category.create({
      data: { slug: "ipa", name: "IPAs", order: 1 },
    });
    beerId = (
      await prisma.beer.create({
        data: {
          slug: "mare-alta",
          name: "Maré Alta",
          style: "American IPA",
          categoryId: category.id,
          abv: 5,
          ibu: 30,
          volumeMl: 500,
          priceCents: 3200,
          // 10 no início; os 2 do pedido pago já saíram do físico (venda), então sobram 8.
          stock: 8,
        },
      })
    ).id;
  });

  afterAll(() => prisma.onModuleDestroy());

  /** Pedido de 2 unidades no status dado: pago em diante já consumiu a reserva e baixou o físico. */
  async function createOrder(status: Status): Promise<string> {
    seq += 1;
    const awaiting = status === "AWAITING_PAYMENT";
    const order = await prisma.order.create({
      data: {
        number: `#LB${String(seq).padStart(6, "0")}`,
        profileId: customerId,
        status,
        paymentMethod: "PIX",
        subtotalCents: 6400,
        shippingCents: 0,
        totalCents: 6400,
        expiresAt: EXPIRES_AT,
        customerName: "Ana Souza",
        shipZip: "57035000",
        shipStreet: "Rua do Sol",
        shipNumber: "100",
        shipDistrict: "Farol",
        shipCity: "Maceió",
        shipState: "AL",
        reservations: {
          create: {
            beerId,
            quantity: 2,
            expiresAt: EXPIRES_AT,
            ...(awaiting ? {} : { consumedAt: NOW }),
          },
        },
        ...(awaiting ? { pendingDeductions: { create: { beerId, quantity: 2 } } } : {}),
        items: { create: { beerId, name: "Maré Alta", unitPriceCents: 3200, quantity: 2 } },
      },
    });
    return order.id;
  }

  const stock = async () => (await prisma.beer.findUniqueOrThrow({ where: { id: beerId } })).stock;

  describe("advanceStatus", () => {
    it("avança de pago para em preparo e grava quem, quando e o status anterior", async () => {
      const id = await createOrder("PAID");

      const advanced = await orders.advanceStatus(
        id,
        ADMIN_ADVANCES["iniciar-preparo"],
        adminId,
        NOW,
      );

      expect(advanced).toBe(true);
      expect((await prisma.order.findUniqueOrThrow({ where: { id } })).status).toBe("PREPARING");
      expect(await prisma.orderStatusHistory.findMany({ where: { orderId: id } })).toMatchObject([
        { fromStatus: "PAID", toStatus: "PREPARING", actorId: adminId, createdAt: NOW },
      ]);
    });

    it("não avança quando o pedido não está no status de origem (nada muda)", async () => {
      const id = await createOrder("AWAITING_PAYMENT");

      const advanced = await orders.advanceStatus(
        id,
        ADMIN_ADVANCES["iniciar-preparo"],
        adminId,
        NOW,
      );

      expect(advanced).toBe(false);
      expect((await prisma.order.findUniqueOrThrow({ where: { id } })).status).toBe(
        "AWAITING_PAYMENT",
      );
      expect(await prisma.orderStatusHistory.count({ where: { orderId: id } })).toBe(0);
    });

    it("dois toques juntos em Iniciar preparo avançam uma vez só", async () => {
      const id = await createOrder("PAID");

      const results = await Promise.all(
        Array.from({ length: 4 }, () =>
          orders.advanceStatus(id, ADMIN_ADVANCES["iniciar-preparo"], adminId, NOW),
        ),
      );

      expect(results.filter(Boolean)).toHaveLength(1);
      expect(await prisma.orderStatusHistory.count({ where: { orderId: id } })).toBe(1);
    });
  });

  describe("cancelByAdmin", () => {
    it("aguardando pagamento: libera a reserva, descarta a baixa pendente, guarda o motivo e não mexe no estoque", async () => {
      const id = await createOrder("AWAITING_PAYMENT");

      const result = await orders.cancelByAdmin(id, "Cliente desistiu", adminId, NOW);

      expect(result).toBe("cancelled");
      expect(await prisma.order.findUniqueOrThrow({ where: { id } })).toMatchObject({
        status: "CANCELLED",
        cancelReason: "Cliente desistiu",
      });
      expect((await prisma.stockReservation.findMany({ where: { orderId: id } }))[0]).toMatchObject(
        { releasedAt: NOW },
      );
      expect(await prisma.fridgePendingDeduction.count({ where: { orderId: id } })).toBe(0);
      expect(await stock()).toBe(8);
      expect(await prisma.stockMovement.count({ where: { orderId: id } })).toBe(0);
      expect(await prisma.orderStatusHistory.findMany({ where: { orderId: id } })).toMatchObject([
        {
          fromStatus: "AWAITING_PAYMENT",
          toStatus: "CANCELLED",
          reason: "Cliente desistiu",
          actorId: adminId,
        },
      ]);
    });

    for (const status of ["PAID", "PREPARING"] as const) {
      it(`${status}: devolve o físico, grava o movimento de cancelamento e o histórico`, async () => {
        const id = await createOrder(status);

        const result = await orders.cancelByAdmin(id, "Falta de gelo", adminId, NOW);

        expect(result).toBe("cancelled");
        expect(await stock()).toBe(10);
        expect(await prisma.stockMovement.findMany({ where: { orderId: id } })).toMatchObject([
          {
            beerId,
            type: "CANCELLATION",
            quantity: 2,
            balanceAfter: 10,
            actorId: adminId,
            createdAt: NOW,
          },
        ]);
        expect(await prisma.orderStatusHistory.findMany({ where: { orderId: id } })).toMatchObject([
          { fromStatus: status, toStatus: "CANCELLED", reason: "Falta de gelo", actorId: adminId },
        ]);
        expect((await prisma.order.findUniqueOrThrow({ where: { id } })).cancelReason).toBe(
          "Falta de gelo",
        );
      });
    }

    for (const status of ["OUT_FOR_DELIVERY", "DELIVERED"] as const) {
      it(`${status}: conflito, sem mudar nada`, async () => {
        const id = await createOrder(status);

        const result = await orders.cancelByAdmin(id, "x", adminId, NOW);

        expect(result).toBe("conflict");
        expect((await prisma.order.findUniqueOrThrow({ where: { id } })).status).toBe(status);
        expect(await stock()).toBe(8);
        expect(await prisma.stockMovement.count()).toBe(0);
        expect(await prisma.orderStatusHistory.count()).toBe(0);
      });
    }

    it("pedido inexistente", async () => {
      expect(await orders.cancelByAdmin(crypto.randomUUID(), "x", adminId, NOW)).toBe("not-found");
    });

    it("dois cancelamentos juntos de um pedido pago devolvem o estoque e gravam o movimento uma vez só", async () => {
      const id = await createOrder("PAID");

      const results = await Promise.all(
        Array.from({ length: 4 }, () => orders.cancelByAdmin(id, "Duplo toque", adminId, NOW)),
      );

      expect(results.filter((result) => result === "cancelled")).toHaveLength(1);
      expect(results.filter((result) => result === "conflict")).toHaveLength(3);
      expect(await stock()).toBe(10);
      expect(await prisma.stockMovement.count({ where: { orderId: id } })).toBe(1);
      expect(await prisma.orderStatusHistory.count({ where: { orderId: id } })).toBe(1);
    });

    it("cancelar e iniciar o preparo ao mesmo tempo deixa um só resultado", async () => {
      const id = await createOrder("PAID");

      const [cancel, advance] = await Promise.all([
        orders.cancelByAdmin(id, "Corrida", adminId, NOW),
        orders.advanceStatus(id, ADMIN_ADVANCES["iniciar-preparo"], adminId, NOW),
      ]);

      const order = await prisma.order.findUniqueOrThrow({ where: { id } });
      const history = await prisma.orderStatusHistory.findMany({ where: { orderId: id } });
      // Quem avançou primeiro ainda pode ser cancelado depois (em preparo); nunca os dois efeitos
      // ficam pela metade: o estoque só volta se o pedido terminou cancelado, e uma vez só.
      if (order.status === "CANCELLED") {
        expect(cancel).toBe("cancelled");
        expect(await stock()).toBe(10);
        expect(await prisma.stockMovement.count({ where: { orderId: id } })).toBe(1);
        expect(history.length).toBe(advance ? 2 : 1);
      } else {
        expect(order.status).toBe("PREPARING");
        expect(advance).toBe(true);
        expect(cancel).toBe("conflict");
        expect(await stock()).toBe(8);
        expect(history).toHaveLength(1);
      }
    });

    it("cancelar e confirmar o pagamento do mesmo pedido ao mesmo tempo deixa um só resultado", async () => {
      const id = await createOrder("AWAITING_PAYMENT");

      const [cancel, confirmed] = await Promise.all([
        orders.cancelByAdmin(id, "Corrida", adminId, NOW),
        orders.confirmPaymentIfAwaiting(id, adminId, NOW),
      ]);

      const order = await prisma.order.findUniqueOrThrow({ where: { id } });
      if (confirmed) {
        // Pago primeiro: o cancelamento pode ter vindo depois (devolve o físico uma vez) ou perdido.
        expect(["PAID", "CANCELLED"]).toContain(order.status);
        expect(await stock()).toBe(order.status === "CANCELLED" ? 8 : 6);
      } else {
        expect(cancel).toBe("cancelled");
        expect(order.status).toBe("CANCELLED");
        expect(await stock()).toBe(8);
        expect(await prisma.stockMovement.count({ where: { orderId: id } })).toBe(0);
      }
    });
  });
});
