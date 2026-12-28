import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { PrismaService } from "../../../common/prisma/prisma.service.js";
import { resetDatabase } from "../../../common/testing/database.js";
import type { OrderStatus } from "../../../generated/prisma/client.js";
import { PrismaAdminNumbersReader } from "./prisma-admin-numbers-reader.js";

// 27/12/2026 12:00 em Maceió (UTC-3).
const NOW = new Date("2026-12-27T15:00:00.000Z");

describe("PrismaAdminNumbersReader (banco real)", () => {
  const prisma = new PrismaService();
  const reader = new PrismaAdminNumbersReader(prisma);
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

  const order = (
    status: OrderStatus,
    createdAt: string,
    items: { beerId: string; quantity: number }[] = [],
  ) => {
    seq += 1;
    return prisma.order.create({
      data: {
        number: `#LB${String(seq).padStart(6, "0")}`,
        profileId,
        status,
        paymentMethod: "PIX",
        subtotalCents: 1,
        shippingCents: 0,
        totalCents: 1,
        createdAt: new Date(createdAt),
        expiresAt: new Date(createdAt),
        customerName: "Ana",
        customerPhone: "82999990000",
        shipZip: "57035000",
        shipStreet: "Rua",
        shipNumber: "1",
        shipDistrict: "Farol",
        shipCity: "Maceió",
        shipState: "AL",
        items: {
          create: items.map((item) => ({
            ...item,
            name: "nome antigo",
            unitPriceCents: 1,
          })),
        },
      },
    });
  };

  const counts = (porStatus: { status: string; quantity: number }[]) =>
    porStatus.map((s) => [s.status, s.quantity]);

  it("conta pelo status atual os pedidos criados no período, nos seis status e na ordem do fluxo", async () => {
    await order("PAID", "2026-12-27T14:00:00Z");
    await order("PAID", "2026-12-22T14:00:00Z");
    await order("DELIVERED", "2026-12-23T14:00:00Z");
    await order("CANCELLED", "2026-12-24T14:00:00Z");

    const numbers = await reader.read(NOW, 7);

    expect(counts(numbers.byStatus)).toEqual([
      ["aguardando-pagamento", 0],
      ["pago", 2],
      ["em-preparo", 0],
      ["saiu-para-entrega", 0],
      ["entregue", 1],
      ["cancelado", 1],
    ]);
  });

  it("o período conta hoje e começa às 00:00 de Maceió", async () => {
    // 20/12 23:59 e 21/12 00:00 em Maceió.
    await order("PAID", "2026-12-21T02:59:00Z");
    await order("PREPARING", "2026-12-21T03:00:00Z");

    const week = await reader.read(NOW, 7);

    expect(counts(week.byStatus)).toContainEqual(["pago", 0]);
    expect(counts(week.byStatus)).toContainEqual(["em-preparo", 1]);
  });

  it("em 30 dias entra o pedido de 28/11 e não o de 27/11", async () => {
    await order("PAID", "2026-11-28T03:00:00Z");
    await order("DELIVERED", "2026-11-28T02:59:00Z");

    const month = await reader.read(NOW, 30);

    expect(counts(month.byStatus)).toContainEqual(["pago", 1]);
    expect(counts(month.byStatus)).toContainEqual(["entregue", 0]);
  });

  const beer = (name: string, active = true, id?: string) =>
    prisma.beer.create({
      data: {
        ...(id ? { id } : {}),
        slug: `b${(seq += 1)}`,
        name,
        style: "IPA",
        categoryId,
        abv: 5,
        ibu: 30,
        volumeMl: 500,
        priceCents: 3000,
        active,
      },
    });

  it("as mais pedidas somam unidades de pagos em diante, desempatam pelo nome e param em 5", async () => {
    const sold: [string, number][] = [
      ["Umbu Gose", 3],
      ["Cupuaçu Ale", 7],
      ["Leguelé Kölsch", 1],
      ["Maré Alta", 4],
      ["Barra Nova", 2],
      ["Avermelhou", 7],
    ];
    const ids = new Map<string, string>();
    // No empate em 7, o id vai contra o nome: sem o desempate pelo nome, Cupuaçu viria antes.
    const fixedIds: Record<string, string> = {
      "Cupuaçu Ale": "00000000-0000-4000-8000-000000000001",
      Avermelhou: "00000000-0000-4000-8000-000000000002",
    };
    for (const [name, quantity] of sold) {
      const { id } = await beer(name, name !== "Umbu Gose", fixedIds[name]);
      ids.set(name, id);
      await order("PAID", "2026-12-26T14:00:00Z", [{ beerId: id, quantity }]);
    }
    const maré = ids.get("Maré Alta")!;
    await order("PREPARING", "2026-12-26T14:00:00Z", [{ beerId: maré, quantity: 2 }]);
    await order("OUT_FOR_DELIVERY", "2026-12-26T14:00:00Z", [{ beerId: maré, quantity: 2 }]);
    await order("DELIVERED", "2026-12-26T14:00:00Z", [{ beerId: maré, quantity: 1 }]);
    const { id: sour } = await beer("Cajupá Sour");
    await order("CANCELLED", "2026-12-26T14:00:00Z", [{ beerId: sour, quantity: 10 }]);
    await order("AWAITING_PAYMENT", "2026-12-26T14:00:00Z", [{ beerId: sour, quantity: 10 }]);
    await order("PAID", "2026-12-01T14:00:00Z", [{ beerId: sour, quantity: 10 }]);

    const { topBeers } = await reader.read(NOW, 7);

    expect(topBeers.map((b) => [b.name, b.units])).toEqual([
      ["Maré Alta", 9],
      ["Avermelhou", 7],
      ["Cupuaçu Ale", 7],
      ["Umbu Gose", 3],
      ["Barra Nova", 2],
    ]);
    expect(topBeers[0]?.beerId).toBe(maré);
  });

  it("sem pedidos no período não há mais pedidas", async () => {
    expect((await reader.read(NOW, 7)).topBeers).toEqual([]);
  });
});
