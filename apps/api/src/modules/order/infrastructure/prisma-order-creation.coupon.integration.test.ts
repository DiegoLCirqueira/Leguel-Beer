import { randomUUID } from "node:crypto";
import type { CriarPedidoRequest } from "@leguele/shared";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { PrismaService } from "../../../common/prisma/prisma.service.js";
import { resetDatabase } from "../../../common/testing/database.js";
import { CreateOrder } from "../application/create-order.js";
import { CouponRejectedError, OutOfStockError, PendingOrderError } from "../domain/order-errors.js";
import { FakeCustomers, FakeFridge, FakeShipping } from "../testing/create-order-fakes.js";
import { PrismaOrderCreation } from "./prisma-order-creation.js";

const AGORA = new Date("2026-11-16T15:00:00.000Z");
const CODE = "LEGUELE10";

describe("PrismaOrderCreation com cupom (banco real)", () => {
  const prisma = new PrismaService();
  let beerId: string;

  beforeEach(async () => {
    await resetDatabase(prisma);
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
          priceCents: 4_000,
          stock: 50,
        },
      })
    ).id;
  });
  afterAll(() => prisma.onModuleDestroy());

  const addCoupon = (data: { maxUses?: number; minSubtotalCents?: number } = {}) =>
    prisma.coupon.create({
      data: {
        code: CODE,
        type: "PERCENT",
        value: 10,
        validUntil: new Date("2026-11-16"),
        ...data,
      },
    });
  const usedCount = async () =>
    (await prisma.coupon.findUniqueOrThrow({ where: { code: CODE } })).usedCount;

  async function addCustomer(): Promise<string> {
    const id = randomUUID();
    await prisma.profile.create({
      data: {
        id,
        email: `${id}@leguele.test`,
        nome: "Ana Souza",
        termsVersion: "2026-10-30",
        privacyVersion: "2026-10-30",
        termsAcceptedAt: new Date("2026-10-30T12:00:00.000Z"),
      },
    });
    return id;
  }

  /** Cada chamada tem a própria fila em memória, como duas instâncias da API: só o banco as segura. */
  function useCase(ownerId: string, quantity = 2, now: () => Date = () => AGORA) {
    const customers = new FakeCustomers();
    customers.customers.set(ownerId, {
      nome: "Ana Souza",
      telefone: null,
      dataNascimento: "1990-01-01",
    });
    const fridge = new FakeFridge();
    fridge.lines = [{ beerId, name: "Maré Alta", priceCents: 4_000, quantity }];
    let numbers = Math.floor(Math.random() * 900_000);
    const create = new CreateOrder({
      customers,
      shipping: new FakeShipping(customers.customers),
      fridge,
      creation: new PrismaOrderCreation(prisma),
      now,
      newId: randomUUID,
      newNumber: () => `#LB${String(numbers++).padStart(6, "0")}`,
    });
    // 2 x R$ 40,00 = R$ 80,00; 10% = R$ 8,00; frete R$ 13,00.
    const request = (total: number): CriarPedidoRequest => ({
      modo: "entrega",
      enderecoId: "casa",
      pagamento: { tipo: "pix" },
      totalVistoCentavos: total,
      cupom: CODE,
    });
    return (key = "chave-de-idempotencia-0001", total = 8_500) =>
      create.execute({ ownerId, key, request: request(total) });
  }

  it("grava o código e o desconto no pedido e soma um uso, com o subtotal igual ao mínimo", async () => {
    await addCoupon({ minSubtotalCents: 8_000 });
    const owner = await addCustomer();

    const { body } = await useCase(owner)();

    expect(await prisma.order.findUniqueOrThrow({ where: { id: body.id } })).toMatchObject({
      couponCode: CODE,
      discountCents: 800,
      subtotalCents: 8_000,
      totalCents: 8_500,
    });
    expect(await usedCount()).toBe(1);
  });

  it("disputa pelo último uso: um cliente leva, o outro ouve que esgotou e fica sem pedido", async () => {
    await addCoupon({ maxUses: 1 });
    const [ana, bia] = [await addCustomer(), await addCustomer()];

    const results = await Promise.allSettled([useCase(ana)(), useCase(bia)()]);

    expect(results.map((result) => result.status).sort()).toEqual(["fulfilled", "rejected"]);
    const refused = results.find((result) => result.status === "rejected");
    expect(refused?.reason).toBeInstanceOf(CouponRejectedError);
    expect(refused?.reason).toMatchObject({ reason: "esgotado" });
    expect(await prisma.order.count()).toBe(1);
    expect(await usedCount()).toBe(1);
  });

  it("duas criações simultâneas da mesma conta usam o cupom uma vez só", async () => {
    await addCoupon();
    const owner = await addCustomer();

    const results = await Promise.allSettled([
      useCase(owner)("chave-de-idempotencia-0001"),
      useCase(owner)("chave-de-idempotencia-0002"),
    ]);

    expect(results.map((result) => result.status).sort()).toEqual(["fulfilled", "rejected"]);
    const refused = results.find((result) => result.status === "rejected");
    expect(refused?.reason).toBeInstanceOf(PendingOrderError);
    expect(await usedCount()).toBe(1);
  });

  it("um uso por conta: pedido pago conta, cancelado não", async () => {
    await addCoupon();
    const owner = await addCustomer();
    const { body } = await useCase(owner)();
    await prisma.order.update({ where: { id: body.id }, data: { status: "PAID" } });

    await expect(useCase(owner)("chave-de-idempotencia-0002")).rejects.toMatchObject({
      reason: "ja-usado",
    });

    await prisma.order.update({ where: { id: body.id }, data: { status: "CANCELLED" } });
    await expect(useCase(owner)("chave-de-idempotencia-0003")).resolves.toMatchObject({
      status: 201,
    });
  });

  it("pedido aguardando pagamento já vencido não conta como uso da conta", async () => {
    await addCoupon();
    const owner = await addCustomer();
    await useCase(owner)();
    const later = new Date(AGORA.getTime() + 31 * 60_000);

    await expect(
      useCase(owner, 2, () => later)("chave-de-idempotencia-0002"),
    ).resolves.toMatchObject({ status: 201 });
  });

  it("pedido recusado por estoque não gasta o cupom", async () => {
    await addCoupon();
    const owner = await addCustomer();

    // 60 x R$ 40,00 com 10% = R$ 2.160,00, sem frete.
    await expect(useCase(owner, 60)(undefined, 216_000)).rejects.toBeInstanceOf(OutOfStockError);

    expect(await usedCount()).toBe(0);
  });
});
