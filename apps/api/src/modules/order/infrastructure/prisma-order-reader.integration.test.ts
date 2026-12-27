import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { PrismaService } from "../../../common/prisma/prisma.service.js";
import { resetDatabase } from "../../../common/testing/database.js";
import { PrismaOrderReader } from "./prisma-order-reader.js";

const T0 = new Date("2026-11-27T14:00:00.000Z");

describe("PrismaOrderReader (banco real)", () => {
  const prisma = new PrismaService();
  const reader = new PrismaOrderReader(prisma);
  let ana: string;
  let bruno: string;
  let beerA: string;
  let beerB: string;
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
    const beer = (name: string, slug: string) =>
      prisma.beer
        .create({
          data: {
            slug,
            name,
            style: "American IPA",
            categoryId: category.id,
            abv: 5,
            ibu: 30,
            volumeMl: 500,
            priceCents: 2000,
            stock: 50,
          },
        })
        .then((b) => b.id);
    beerA = await beer("Maré Alta", "mare-alta");
    beerB = await beer("Brisa Leve", "brisa-leve");
  });

  afterAll(() => prisma.onModuleDestroy());

  /** Cria o pedido direto no banco, sem passar pelo checkout. */
  async function createOrder(
    profileId: string,
    createdAt: Date,
    extra: {
      status?: "AWAITING_PAYMENT" | "PAID" | "CANCELLED";
      id?: string;
      pickup?: boolean;
      history?: { to: "AWAITING_PAYMENT" | "PAID"; at: Date }[];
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
        subtotalCents: 6000,
        shippingCents: 1290,
        totalCents: 7290,
        expiresAt: new Date(createdAt.getTime() + 30 * 60_000),
        cancelReason: "motivo interno",
        customerName: "Ana Souza",
        customerPhone: "82999990000",
        ...(extra.pickup
          ? { deliveryMode: "PICKUP" as const, shippingCents: 0, totalCents: 6000 }
          : {
              shipZip: "57035000",
              shipStreet: "Rua do Sol",
              shipNumber: "100",
              shipDistrict: "Farol",
              shipCity: "Maceió",
              shipState: "AL",
            }),
        createdAt,
        items: {
          create: [
            { beerId: beerA, name: "Maré Alta", unitPriceCents: 2000, quantity: 2 },
            { beerId: beerB, name: "Brisa Leve", unitPriceCents: 2000, quantity: 1 },
          ],
        },
        statusHistory: {
          create: (extra.history ?? [{ to: "AWAITING_PAYMENT", at: createdAt }]).map((h) => ({
            toStatus: h.to,
            createdAt: h.at,
            reason: "motivo interno",
          })),
        },
      },
    });
  }

  it("lista só os pedidos do cliente, do mais recente ao mais antigo, com quantidade de itens e nomes", async () => {
    const old = await createOrder(ana, T0);
    await createOrder(bruno, new Date(T0.getTime() + 30_000));
    const recent = await createOrder(ana, new Date(T0.getTime() + 60_000));

    const rows = await reader.listOwned(ana, { after: null, limit: 20 });

    expect(rows.map((r) => r.id)).toEqual([recent.id, old.id]);
    expect(rows[0]).toMatchObject({
      status: "pago",
      itemCount: 3,
      beerNames: ["Brisa Leve", "Maré Alta"],
      totalCents: 7290,
    });
  });

  it("filtra por status só entre os pedidos do próprio cliente e pagina com o filtro", async () => {
    const pago = await createOrder(ana, T0);
    await createOrder(ana, new Date(T0.getTime() + 1000), { status: "CANCELLED" });
    const pagoDeBruno = await createOrder(bruno, new Date(T0.getTime() + 2000));
    const pagoRecente = await createOrder(ana, new Date(T0.getTime() + 3000));

    const rows = await reader.listOwned(ana, { after: null, limit: 20, status: "pago" });
    const segunda = await reader.listOwned(ana, {
      after: { createdAt: pagoRecente.createdAt, id: pagoRecente.id },
      limit: 20,
      status: "pago",
    });

    expect(rows.map((r) => r.id)).toEqual([pagoRecente.id, pago.id]);
    expect(rows.map((r) => r.id)).not.toContain(pagoDeBruno.id);
    expect(segunda.map((r) => r.id)).toEqual([pago.id]);
    expect(await reader.listOwned(ana, { after: null, limit: 20, status: "entregue" })).toEqual([]);
  });

  it("pagina com pedidos de dois clientes intercalados e criados no mesmo instante, sem buraco nem repetição", async () => {
    const mine: string[] = [];
    for (let i = 0; i < 5; i += 1) {
      // Dois pares no mesmo instante: só o id desempata.
      const at = new Date(T0.getTime() + Math.floor(i / 2) * 1000);
      mine.push((await createOrder(ana, at)).id);
      await createOrder(bruno, at);
    }

    const seen: string[] = [];
    let after: { createdAt: Date; id: string } | null = null;
    for (;;) {
      const page = await reader.listOwned(ana, { after, limit: 2 });
      seen.push(...page.map((row) => row.id));
      const last = page[page.length - 1];
      if (page.length < 2 || !last) break;
      after = { createdAt: last.createdAt, id: last.id };
    }

    expect(seen).toHaveLength(5);
    expect([...seen].sort()).toEqual([...mine].sort());
  });

  it("lê o pedido de retirada com o modo e sem endereço; o pedido antigo vale entrega", async () => {
    const pickup = await createOrder(ana, T0, { pickup: true });
    const delivery = await createOrder(ana, new Date(T0.getTime() + 1000));

    expect(await reader.findOwned(ana, pickup.id)).toMatchObject({
      mode: "retirada",
      shipTo: null,
      shippingCents: 0,
    });
    expect(await reader.findOwned(ana, delivery.id)).toMatchObject({ mode: "entrega" });
  });

  it("lê um pedido do cliente com itens, valores, endereço de entrega e o histórico do mais antigo ao mais recente", async () => {
    const paidAt = new Date(T0.getTime() + 120_000);
    // O histórico entra fora de ordem: quem ordena é o leitor.
    const order = await createOrder(ana, T0, {
      history: [
        { to: "PAID", at: paidAt },
        { to: "AWAITING_PAYMENT", at: T0 },
      ],
    });

    const detail = await reader.findOwned(ana, order.id);

    expect(detail).toMatchObject({
      id: order.id,
      status: "pago",
      createdAt: T0,
      expiresAt: new Date(T0.getTime() + 30 * 60_000),
      payment: { tipo: "pix" },
      subtotalCents: 6000,
      shippingCents: 1290,
      totalCents: 7290,
      shipTo: {
        zip: "57035000",
        street: "Rua do Sol",
        number: "100",
        complement: null,
        district: "Farol",
        city: "Maceió",
        state: "AL",
      },
      history: [
        { status: "aguardando-pagamento", at: T0 },
        { status: "pago", at: paidAt },
      ],
    });
    expect(detail?.items).toEqual([
      {
        beerId: beerB,
        name: "Brisa Leve",
        priceCents: 2000,
        quantity: 1,
        volumeMl: 500,
        imageUrl: null,
      },
      {
        beerId: beerA,
        name: "Maré Alta",
        priceCents: 2000,
        quantity: 2,
        volumeMl: 500,
        imageUrl: null,
      },
    ]);
  });

  it("o item traz o volume e a imagem de hoje da cerveja, mesmo inativa; nome e preço seguem os da compra", async () => {
    const order = await createOrder(ana, T0);
    await prisma.beer.update({
      where: { id: beerA },
      data: {
        name: "Maré Alta Reserva",
        priceCents: 9000,
        volumeMl: 600,
        imageUrl: "https://cdn.leguele.test/mare-alta.png",
        active: false,
      },
    });

    const detail = await reader.findOwned(ana, order.id);

    expect(detail?.items).toContainEqual({
      beerId: beerA,
      name: "Maré Alta",
      priceCents: 2000,
      quantity: 2,
      volumeMl: 600,
      imageUrl: "https://cdn.leguele.test/mare-alta.png",
    });
    expect(detail?.items).toContainEqual(
      expect.objectContaining({ beerId: beerB, volumeMl: 500, imageUrl: null }),
    );
  });

  it("não devolve o pedido de outro cliente nem um id que não existe", async () => {
    const others = await createOrder(bruno, T0);

    expect(await reader.findOwned(ana, others.id)).toBeNull();
    expect(await reader.findOwned(ana, crypto.randomUUID())).toBeNull();
  });

  it("aponta só os pedidos do cliente que aguardam pagamento com a validade vencida", async () => {
    const at = new Date(T0.getTime() + 31 * 60_000);
    const due = await createOrder(ana, T0, { status: "AWAITING_PAYMENT" });
    await createOrder(ana, new Date(T0.getTime() + 10 * 60_000), { status: "AWAITING_PAYMENT" });
    await createOrder(ana, T0, { status: "PAID" });
    await createOrder(bruno, T0, { status: "AWAITING_PAYMENT" });

    expect(await reader.findDueOwnedIds(ana, at, 20)).toEqual([due.id]);
  });

  it("limita os vencidos ao máximo pedido, os mais antigos primeiro", async () => {
    const at = new Date(T0.getTime() + 3_600_000);
    const first = await createOrder(ana, T0, { status: "AWAITING_PAYMENT" });
    const second = await createOrder(ana, new Date(T0.getTime() + 60_000), {
      status: "AWAITING_PAYMENT",
    });
    await createOrder(ana, new Date(T0.getTime() + 120_000), { status: "AWAITING_PAYMENT" });

    expect(await reader.findDueOwnedIds(ana, at, 2)).toEqual([first.id, second.id]);
  });
});
