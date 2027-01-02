import { randomUUID } from "node:crypto";
import type { CriarPedidoRequest } from "@leguele/shared";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { PrismaService } from "../../../common/prisma/prisma.service.js";
import { resetDatabase } from "../../../common/testing/database.js";
import { CreateOrder } from "../application/create-order.js";
import type { CreateOrderUnit, OrderCreation } from "../domain/create-order-ports.js";
import { FakeCustomers, FakeFridge, FakeShipping } from "../testing/create-order-fakes.js";
import { PrismaOrderCreation } from "./prisma-order-creation.js";
import { PrismaOrderRepository } from "./prisma-order-repository.js";

const AGORA = new Date("2026-11-16T15:00:00.000Z");
const CODE = "LEGUELE10";

/**
 * Criar um pedido e cancelar outro da mesma conta ao mesmo tempo. A criação é parada logo depois de
 * pegar a trava disputada, o cancelamento entra e espera, e a criação segue: com ordens de trava
 * diferentes, o Postgres derruba um dos dois (40P01).
 */
describe("travas da criação e do cancelamento do mesmo cliente (banco real)", () => {
  const prisma = new PrismaService();
  const repository = new PrismaOrderRepository(prisma);
  let beerId: string;
  let owner: string;

  beforeEach(async () => {
    await resetDatabase(prisma);
    owner = randomUUID();
    await prisma.profile.create({
      data: {
        id: owner,
        email: "ana@leguele.test",
        nome: "Ana Souza",
        termsVersion: "2026-10-30",
        privacyVersion: "2026-10-30",
        termsAcceptedAt: AGORA,
      },
    });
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
    await prisma.coupon.create({
      data: {
        code: CODE,
        type: "PERCENT",
        value: 10,
        validUntil: new Date("2026-12-31"),
        usedCount: 1,
      },
    });
  });
  afterAll(() => prisma.onModuleDestroy());

  /** Um pedido anterior da conta, com uma reserva (consumida, se já foi pago). */
  async function previousOrder(data: { status: "AWAITING_PAYMENT" | "PAID"; coupon?: string }) {
    const discount = data.coupon ? 400 : 0;
    const order = await prisma.order.create({
      data: {
        number: "#LB000001",
        profileId: owner,
        status: data.status,
        paymentMethod: "PIX",
        deliveryMode: "PICKUP",
        subtotalCents: 4_000,
        shippingCents: 0,
        couponCode: data.coupon ?? null,
        discountCents: discount,
        totalCents: 4_000 - discount,
        // Já venceu: o cupom dele não conta como uso, mas o cron ainda vai cancelá-lo.
        expiresAt: new Date(AGORA.getTime() - 60_000),
        customerName: "Ana Souza",
        reservations: {
          create: {
            beerId,
            quantity: 1,
            expiresAt: new Date(AGORA.getTime() - 60_000),
            consumedAt: data.status === "PAID" ? AGORA : null,
          },
        },
      },
    });
    return order.id;
  }

  /** A criação para em `pauseAfter` até o teste mandar seguir. */
  function pausedCreation(pauseAfter: "lockCoupon" | "lockAvailability") {
    let reached!: () => void;
    let resume!: () => void;
    const atPause = new Promise<void>((resolve) => (reached = resolve));
    const gate = new Promise<void>((resolve) => (resume = resolve));
    const pause = async <T>(step: string, result: T): Promise<T> => {
      if (step === pauseAfter) {
        reached();
        await gate;
      }
      return result;
    };
    const real = new PrismaOrderCreation(prisma);
    const creation: OrderCreation = {
      run: (ownerId, work) =>
        real.run(ownerId, (unit) => {
          const paused: CreateOrderUnit = {
            findStoredResponse: (key, at) => unit.findStoredResponse(key, at),
            findPendingOrderId: (at) => unit.findPendingOrderId(at),
            lockCoupon: async (code, at) => pause("lockCoupon", await unit.lockCoupon(code, at)),
            lockAvailability: async (ids, at) =>
              pause("lockAvailability", await unit.lockAvailability(ids, at)),
            insert: (order, idempotency) => unit.insert(order, idempotency),
          };
          return work(paused);
        }),
    };
    return { creation, atPause, resume };
  }

  function createOrder(creation: OrderCreation, coupon?: string) {
    const customers = new FakeCustomers();
    customers.customers.set(owner, {
      nome: "Ana Souza",
      telefone: null,
      dataNascimento: "1990-01-01",
    });
    const fridge = new FakeFridge();
    fridge.lines = [{ beerId, name: "Maré Alta", priceCents: 4_000, quantity: 1 }];
    const request: CriarPedidoRequest = {
      modo: "retirada",
      pagamento: { tipo: "pix" },
      totalVistoCentavos: coupon ? 3_600 : 4_000,
      cupom: coupon,
    };
    return new CreateOrder({
      customers,
      shipping: new FakeShipping(customers.customers),
      fridge,
      creation,
      now: () => AGORA,
      newId: randomUUID,
      newNumber: () => "#LB000002",
    }).execute({ ownerId: owner, key: "chave-de-idempotencia-0001", request });
  }

  /** Espera alguém ficar parado numa trava do banco: é o cancelamento, atrás da criação. */
  async function someoneWaitingForALock() {
    for (let attempt = 0; attempt < 200; attempt += 1) {
      const [row] = await prisma.$queryRaw<{ waiting: number }[]>`
        SELECT count(*)::int AS waiting FROM pg_stat_activity
        WHERE datname = current_database() AND wait_event_type = 'Lock'`;
      if (row && row.waiting > 0) return;
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    throw new Error("o cancelamento não chegou a esperar");
  }

  async function race(
    pauseAfter: "lockCoupon" | "lockAvailability",
    coupon: string | undefined,
    cancel: () => Promise<unknown>,
  ) {
    const { creation, atPause, resume } = pausedCreation(pauseAfter);
    const creating = createOrder(creation, coupon);
    await atPause;
    const cancelling = cancel();
    await someoneWaitingForALock();
    resume();
    const results = await Promise.allSettled([creating, cancelling]);
    return results.map((result) => (result.status === "fulfilled" ? "ok" : String(result.reason)));
  }

  it("com cupom: expirar o pedido antigo enquanto o novo usa o mesmo cupom não dá deadlock", async () => {
    const old = await previousOrder({ status: "AWAITING_PAYMENT", coupon: CODE });

    const results = await race("lockCoupon", CODE, () =>
      repository.cancelIfAwaitingPayment(old, "pagamento não concluído", AGORA),
    );

    expect(results).toEqual(["ok", "ok"]);
    // Um uso devolvido pelo antigo, um somado pelo novo.
    expect((await prisma.coupon.findFirstOrThrow()).usedCount).toBe(1);
  });

  it("sem cupom: o admin cancelar um pedido pago da mesma cerveja não dá deadlock", async () => {
    const old = await previousOrder({ status: "PAID" });

    const results = await race("lockAvailability", undefined, () =>
      repository.cancelByAdmin(old, "cliente desistiu", owner, AGORA),
    );

    expect(results).toEqual(["ok", "ok"]);
  });
});
