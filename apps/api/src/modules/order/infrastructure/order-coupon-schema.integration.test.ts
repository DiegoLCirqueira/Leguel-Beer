import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { PrismaService } from "../../../common/prisma/prisma.service.js";
import { resetDatabase } from "../../../common/testing/database.js";

describe("regras do schema dos cupons (banco real, LB-53)", () => {
  const prisma = new PrismaService();
  let profileId: string;

  beforeEach(async () => {
    await resetDatabase(prisma);
    profileId = (
      await prisma.profile.create({ data: { id: crypto.randomUUID(), email: "a@x.test" } })
    ).id;
  });

  afterAll(() => prisma.onModuleDestroy());

  const cupom = (overrides: object = {}) => ({
    code: "LEGUELE10",
    type: "PERCENT" as const,
    value: 10,
    validUntil: new Date("2026-12-31"),
    ...overrides,
  });

  const pedido = (overrides: object = {}) => ({
    number: "#LB482731",
    profileId,
    paymentMethod: "PIX" as const,
    subtotalCents: 6400,
    shippingCents: 1300,
    totalCents: 7700,
    expiresAt: new Date("2026-12-27T10:30:00.000Z"),
    customerName: "Ana Souza",
    customerPhone: "82999990000",
    shipZip: "57035000",
    shipStreet: "Rua do Sol",
    shipNumber: "100",
    shipDistrict: "Farol",
    shipCity: "Maceió",
    shipState: "AL",
    ...overrides,
  });

  it("cupom nasce ativo e sem usos, e o código é único", async () => {
    const criado = await prisma.coupon.create({ data: cupom() });

    expect(criado).toMatchObject({ active: true, usedCount: 0, maxUses: null });
    await expect(prisma.coupon.create({ data: cupom() })).rejects.toThrow(/Unique constraint/);
  });

  it.each([
    ["código minúsculo", { code: "leguele10" }],
    ["código curto", { code: "AB" }],
    ["percentual 0", { value: 0 }],
    ["percentual acima de 90", { value: 91 }],
    ["fixo sem mínimo", { type: "FIXED", value: 1000 }],
    ["fixo com mínimo igual ao valor", { type: "FIXED", value: 1000, minSubtotalCents: 1000 }],
    ["mínimo zero", { minSubtotalCents: 0 }],
    ["limite zero", { maxUses: 0 }],
    ["usos negativos", { usedCount: -1 }],
  ])("o banco recusa cupom com %s", async (_caso, errado) => {
    await expect(prisma.coupon.create({ data: cupom(errado) })).rejects.toThrow(
      /check|constraint/i,
    );
  });

  it("pedido sem cupom nasce com desconto 0; com cupom, o total é subtotal - desconto + frete", async () => {
    const sem = await prisma.order.create({ data: pedido() });
    const com = await prisma.order.create({
      data: pedido({
        number: "#LB482732",
        couponCode: "LEGUELE10",
        discountCents: 640,
        totalCents: 7060,
      }),
    });

    expect(sem).toMatchObject({ couponCode: null, discountCents: 0 });
    expect(com.discountCents).toBe(640);
  });

  it.each([
    ["negativo", { couponCode: "X10", discountCents: -1, totalCents: 7701 }],
    ["maior que o subtotal", { couponCode: "X10", discountCents: 6401, totalCents: 1299 }],
    ["sem código de cupom", { discountCents: 640, totalCents: 7060 }],
    ["fora da conta do total", { couponCode: "X10", discountCents: 640, totalCents: 7700 }],
  ])("o banco recusa desconto %s", async (_caso, errado) => {
    await expect(prisma.order.create({ data: pedido(errado) })).rejects.toThrow(
      /orders_amounts_check/,
    );
  });

  it("o desconto não aceita nulo (com nulo a restrição deixaria passar qualquer total)", async () => {
    await expect(
      prisma.$executeRawUnsafe(
        `INSERT INTO orders (id, number, profile_id, payment_method, subtotal_cents, shipping_cents,
           total_cents, discount_cents, expires_at, updated_at, customer_name, delivery_mode)
         VALUES (gen_random_uuid(), '#LB000001', '${profileId}', 'PIX', 100, 0, 1, NULL, now(), now(), 'Ana', 'PICKUP')`,
      ),
    ).rejects.toThrow(/discount_cents/);
  });
});
