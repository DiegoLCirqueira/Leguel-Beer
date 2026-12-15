import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { PrismaService } from "../../../common/prisma/prisma.service.js";
import { resetDatabase } from "../../../common/testing/database.js";
import { PrismaAdminOrderReader } from "./prisma-admin-order-reader.js";

const T0 = new Date("2026-12-01T14:00:00.000Z");

describe("PrismaAdminOrderReader (banco real)", () => {
  const prisma = new PrismaService();
  const reader = new PrismaAdminOrderReader(prisma);
  let ana: string;
  let bruno: string;
  let beer: string;
  let seq = 0;

  beforeEach(async () => {
    await resetDatabase(prisma);
    seq = 0;
    ana = (await prisma.profile.create({ data: { id: crypto.randomUUID(), email: "a@x.test" } }))
      .id;
    bruno = (await prisma.profile.create({ data: { id: crypto.randomUUID(), email: "b@x.test" } }))
      .id;
    const category = await prisma.category.create({
      data: { slug: "ipa", name: "IPAs", order: 1 },
    });
    beer = (
      await prisma.beer.create({
        data: {
          slug: "mare-alta",
          name: "Maré Alta",
          style: "American IPA",
          categoryId: category.id,
          abv: 5,
          ibu: 30,
          volumeMl: 500,
          priceCents: 2000,
          stock: 50,
        },
      })
    ).id;
  });

  afterAll(() => prisma.onModuleDestroy());

  async function createOrder(
    profileId: string,
    createdAt: Date,
    extra: {
      status?: "AWAITING_PAYMENT" | "PAID" | "CANCELLED";
      id?: string;
      pickup?: boolean;
      name?: string;
      cancelReason?: string;
    } = {},
  ) {
    seq += 1;
    return prisma.order.create({
      data: {
        id: extra.id,
        number: `#LB${String(seq).padStart(6, "0")}`,
        profileId,
        status: extra.status ?? "PAID",
        paymentMethod: "PIX",
        subtotalCents: 4000,
        shippingCents: 500,
        totalCents: 4500,
        expiresAt: new Date(createdAt.getTime() + 30 * 60_000),
        cancelReason: extra.cancelReason ?? null,
        customerName: extra.name ?? "Ana Souza",
        customerPhone: "82999990000",
        ...(extra.pickup
          ? { deliveryMode: "PICKUP" as const, shippingCents: 0, totalCents: 4000 }
          : {
              shipZip: "57035000",
              shipStreet: "Rua do Sol",
              shipNumber: "100",
              shipDistrict: "Farol",
              shipCity: "Maceió",
              shipState: "AL",
            }),
        createdAt,
        items: { create: { beerId: beer, name: "Maré Alta", unitPriceCents: 2000, quantity: 2 } },
      },
    });
  }

  const min = (n: number) => new Date(T0.getTime() + n * 60_000);

  describe("list", () => {
    it("lista pedidos de clientes diferentes, do mais recente ao mais antigo", async () => {
      const a = await createOrder(ana, min(0));
      const b = await createOrder(bruno, min(1));
      const c = await createOrder(ana, min(2));

      const rows = await reader.list({ after: null, limit: 10 });

      expect(rows.map((row) => row.id)).toEqual([c.id, b.id, a.id]);
    });

    it("a linha traz só id, número, status, data, total e bairro (nulo na retirada)", async () => {
      const entrega = await createOrder(ana, min(0));
      const retirada = await createOrder(ana, min(1), { pickup: true });

      const rows = await reader.list({ after: null, limit: 10 });

      expect(rows).toEqual([
        {
          id: retirada.id,
          number: retirada.number,
          status: "pago",
          createdAt: min(1),
          totalCents: 4000,
          district: null,
        },
        {
          id: entrega.id,
          number: entrega.number,
          status: "pago",
          createdAt: min(0),
          totalCents: 4500,
          district: "Farol",
        },
      ]);
      expect(JSON.stringify(rows)).not.toMatch(/Ana|8299999|Rua do Sol/);
    });

    it("filtra por status", async () => {
      await createOrder(ana, min(0));
      const awaiting = await createOrder(bruno, min(1), { status: "AWAITING_PAYMENT" });

      const rows = await reader.list({ after: null, limit: 10, status: "aguardando-pagamento" });

      expect(rows.map((row) => row.id)).toEqual([awaiting.id]);
    });

    it("a página seguinte começa depois do cursor, sem repetir nem pular pedido (empate de data)", async () => {
      const ids = ["00000000-0000-4000-8000-000000000001", "00000000-0000-4000-8000-000000000002"];
      const a = await createOrder(ana, min(0), { id: ids[0] });
      const b = await createOrder(bruno, min(0), { id: ids[1] });
      const c = await createOrder(ana, min(5));

      const first = await reader.list({ after: null, limit: 2 });
      const last = first[1]!;
      const second = await reader.list({
        after: { createdAt: last.createdAt, id: last.id },
        limit: 2,
      });

      expect(first.map((row) => row.id)).toEqual([c.id, b.id]);
      expect(second.map((row) => row.id)).toEqual([a.id]);
    });
  });

  describe("find", () => {
    it("lê o pedido de qualquer cliente com cliente mínimo, endereço, itens e motivo", async () => {
      const order = await createOrder(bruno, min(0), {
        status: "CANCELLED",
        cancelReason: "Cliente desistiu",
        name: "Bruno Lima",
      });

      const found = await reader.find(order.id);

      expect(found).toMatchObject({
        id: order.id,
        number: order.number,
        status: "cancelado",
        mode: "entrega",
        customerName: "Bruno Lima",
        customerPhone: "82999990000",
        cancelReason: "Cliente desistiu",
        items: [{ beerId: beer, name: "Maré Alta", priceCents: 2000, quantity: 2 }],
        shipTo: { zip: "57035000", street: "Rua do Sol", district: "Farol", state: "AL" },
      });
    });

    it("pedido inexistente dá null", async () => {
      expect(await reader.find(crypto.randomUUID())).toBeNull();
    });
  });
});
