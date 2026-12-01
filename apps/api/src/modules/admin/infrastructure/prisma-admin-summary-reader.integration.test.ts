import { estoqueBaixoNoAdmin } from "@leguele/shared";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { PrismaService } from "../../../common/prisma/prisma.service.js";
import { resetDatabase } from "../../../common/testing/database.js";
import { PrismaAdminSummaryReader } from "./prisma-admin-summary-reader.js";
import { PrismaStockRepository } from "./prisma-stock-repository.js";

const NOW = new Date("2026-11-28T15:00:00.000Z");

describe("PrismaAdminSummaryReader (banco real)", () => {
  const prisma = new PrismaService();
  const stock = new PrismaStockRepository(prisma);
  const reader = new PrismaAdminSummaryReader(prisma, stock);
  let profileId: string;
  let categoryId: string;
  let seq = 0;

  beforeEach(async () => {
    await resetDatabase(prisma);
    seq = 0;
    profileId = (
      await prisma.profile.create({ data: { id: crypto.randomUUID(), email: "a@x.test" } })
    ).id;
    categoryId = (await prisma.category.create({ data: { slug: "ipa", name: "IPA", order: 1 } }))
      .id;
  });

  afterAll(() => prisma.onModuleDestroy());

  const beer = async (stock: number, minStock: number, active = true) => {
    seq += 1;
    return prisma.beer.create({
      data: {
        slug: `b${seq}`,
        name: `B${seq}`,
        style: "IPA",
        categoryId,
        abv: 5,
        ibu: 30,
        volumeMl: 500,
        priceCents: 3000,
        stock,
        minStock,
        active,
      },
    });
  };

  const order = async (
    status:
      "PAID" | "PREPARING" | "AWAITING_PAYMENT" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED",
    beerId?: string,
    reserved = 0,
    extra: { createdAt?: Date; totalCents?: number } = {},
  ) => {
    seq += 1;
    const expiresAt = new Date(NOW.getTime() + 10 * 60_000);
    return prisma.order.create({
      data: {
        number: `#LB${String(seq).padStart(6, "0")}`,
        profileId,
        status,
        paymentMethod: "PIX",
        subtotalCents: extra.totalCents ?? 1,
        shippingCents: 0,
        totalCents: extra.totalCents ?? 1,
        expiresAt,
        ...(extra.createdAt ? { createdAt: extra.createdAt } : {}),
        customerName: "Ana",
        customerPhone: "82999990000",
        shipZip: "57035000",
        shipStreet: "Rua",
        shipNumber: "1",
        shipDistrict: "Farol",
        shipCity: "Maceió",
        shipState: "AL",
        ...(beerId && reserved > 0
          ? { reservations: { create: { beerId, quantity: reserved, expiresAt } } }
          : {}),
      },
    });
  };

  it("conta as cervejas ativas com o disponível igual ou abaixo do mínimo", async () => {
    await beer(6, 6);
    await beer(7, 6);
    await beer(0, 6);
    await beer(1, 6, false);

    expect((await reader.read(NOW)).lowStockBeers).toBe(2);
  });

  it("a reserva válida entra no disponível; a vencida não", async () => {
    const reserved = await beer(10, 6);
    await order("AWAITING_PAYMENT", reserved.id, 5);
    const later = new Date(NOW.getTime() + 60 * 60_000);

    expect((await reader.read(NOW)).lowStockBeers).toBe(1);
    expect((await reader.read(later)).lowStockBeers).toBe(0);
  });

  describe("hoje (dia de Maceió, UTC-3)", () => {
    // NOW = 12:00 em Maceió de 28/11; hoje vai de 03:00Z de 28/11 até 03:00Z de 29/11.
    const em = (iso: string) => ({ createdAt: new Date(iso) });

    it("pedidosDeHoje conta os criados hoje em Maceió, de qualquer status, e não os de ontem nem os de amanhã", async () => {
      await order("PAID", undefined, 0, em("2026-11-28T03:00:00.000Z"));
      await order("AWAITING_PAYMENT", undefined, 0, em("2026-11-28T14:59:00.000Z"));
      await order("CANCELLED", undefined, 0, em("2026-11-29T02:59:00.000Z"));
      await order("PAID", undefined, 0, em("2026-11-28T02:59:00.000Z"));
      await order("PAID", undefined, 0, em("2026-11-29T03:00:00.000Z"));

      expect((await reader.read(NOW)).ordersToday).toBe(3);
    });

    it("faturamentoHoje soma os totais de Pago, Em preparo, Saiu e Entregue, e deixa de fora Aguardando e Cancelado", async () => {
      const hoje = em("2026-11-28T10:00:00.000Z");
      await order("PAID", undefined, 0, { ...hoje, totalCents: 1_000 });
      await order("PREPARING", undefined, 0, { ...hoje, totalCents: 2_000 });
      await order("OUT_FOR_DELIVERY", undefined, 0, { ...hoje, totalCents: 4_000 });
      await order("DELIVERED", undefined, 0, { ...hoje, totalCents: 8_000 });
      await order("AWAITING_PAYMENT", undefined, 0, { ...hoje, totalCents: 16_000 });
      await order("CANCELLED", undefined, 0, { ...hoje, totalCents: 32_000 });
      await order("PAID", undefined, 0, { ...em("2026-11-28T02:59:00.000Z"), totalCents: 64_000 });

      expect((await reader.read(NOW)).revenueTodayCents).toBe(15_000);
    });

    it("sem pedidos hoje os dois números são zero", async () => {
      expect(await reader.read(NOW)).toMatchObject({ ordersToday: 0, revenueTodayCents: 0 });
    });
  });

  it("conta só os pedidos pagos que aguardam preparo", async () => {
    await order("PAID");
    await order("PAID");
    await order("PREPARING");
    await order("AWAITING_PAYMENT");

    expect((await reader.read(NOW)).paidOrdersAwaitingPreparation).toBe(2);
  });

  it("concorda com a regra única do selo Baixo da tela de Estoque, nas bordas e com reserva válida ou vencida", async () => {
    // [físico, mínimo, reservado válido, reservado vencido]
    const cases: [number, number, number, number][] = [
      [7, 6, 0, 0],
      [6, 6, 0, 0],
      [5, 6, 0, 0],
      [0, 0, 0, 0],
      [10, 6, 4, 0],
      [10, 6, 3, 0],
      [10, 6, 0, 8],
    ];
    for (const [stock, minStock, valid, expired] of cases) {
      const b = await beer(stock, minStock);
      if (valid > 0) await order("AWAITING_PAYMENT", b.id, valid);
      if (expired > 0) {
        const old = await order("AWAITING_PAYMENT", b.id, expired);
        await prisma.stockReservation.updateMany({
          where: { orderId: old.id },
          data: { expiresAt: new Date(NOW.getTime() - 60_000) },
        });
      }
    }

    const expected = cases.filter(([stock, minStock, valid]) =>
      estoqueBaixoNoAdmin(stock - valid, minStock),
    ).length;

    expect((await reader.read(NOW)).lowStockBeers).toBe(expected);
    expect(expected).toBe(4);
  });

  it("o resumo conta exatamente as cervejas que a lista do Estoque marca como Baixo", async () => {
    const cases: [number, number, number][] = [
      [7, 6, 0],
      [6, 6, 0],
      [5, 6, 0],
      [0, 0, 0],
      [10, 6, 4],
      [10, 6, 3],
    ];
    for (const [stockUnits, minStock, reserved] of cases) {
      const b = await beer(stockUnits, minStock);
      if (reserved > 0) await order("AWAITING_PAYMENT", b.id, reserved);
    }

    const lowInList = (await stock.list(NOW)).filter((item) => item.low).length;

    expect((await reader.read(NOW)).lowStockBeers).toBe(lowInList);
    expect(lowInList).toBe(4);
  });
});
