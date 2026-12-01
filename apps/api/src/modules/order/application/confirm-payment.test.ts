import { beforeEach, describe, expect, it } from "vitest";
import { NotFoundError } from "../../../common/errors/not-found-error.js";
import { OrderExpiredError, PaymentNotConfirmableError } from "../domain/order-errors.js";
import type { ExpirableOrder, OrderRepository } from "../domain/order-repository.js";
import { ConfirmPayment } from "./confirm-payment.js";
import { ExpireOrder } from "./expire-order.js";

const emailsFor: string[] = [];

/** Dono de cada pedido, como o banco responde: quem não é o dono não "tem" o pedido. */
const OWNERS: Record<string, string> = { "order-1": "ana-id" };
const owners = {
  isOwnedBy: async (orderId: string, ownerId: string) => OWNERS[orderId] === ownerId,
};

function confirmPayment(
  orders: OrderRepository,
  now: () => Date,
  emailSent = true,
): ConfirmPayment {
  return new ConfirmPayment(
    orders,
    new ExpireOrder(orders, now),
    now,
    {
      execute: async (orderId) => {
        emailsFor.push(orderId);
        return emailSent;
      },
    },
    owners,
  );
}

const CREATED_AT = new Date("2026-11-14T10:00:00.000Z");

function minutesAfter(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000);
}

class InMemoryOrderRepository implements OrderRepository {
  confirmations: { orderId: string; actorId: string; at: Date }[] = [];
  cancellations: { orderId: string; reason: string; at: Date }[] = [];

  constructor(private readonly orders: ExpirableOrder[]) {}

  async findDueOrderIds(): Promise<string[]> {
    return [];
  }

  async findForExpiration(orderId: string): Promise<ExpirableOrder | null> {
    return this.orders.find((order) => order.id === orderId) ?? null;
  }

  async cancelIfAwaitingPayment(orderId: string, reason: string, at: Date): Promise<boolean> {
    this.cancellations.push({ orderId, reason, at });
    return true;
  }

  async recordExpirationFailure(): Promise<void> {}

  async confirmPaymentIfAwaiting(orderId: string, actorId: string, at: Date): Promise<boolean> {
    const order = this.orders.find((candidate) => candidate.id === orderId);
    if (order?.status !== "aguardando-pagamento") return false;
    this.confirmations.push({ orderId, actorId, at });
    return true;
  }
}

function awaitingOrder(overrides: Partial<ExpirableOrder> = {}): ExpirableOrder {
  return {
    id: "order-1",
    status: "aguardando-pagamento",
    expiresAt: minutesAfter(CREATED_AT, 30),
    ...overrides,
  };
}

describe("ConfirmPayment", () => {
  beforeEach(() => {
    emailsFor.length = 0;
  });

  it("confirma o pagamento do pedido aguardando, 10 minutos depois de criado, em nome do admin", async () => {
    const now = minutesAfter(CREATED_AT, 10);
    const orders = new InMemoryOrderRepository([awaitingOrder()]);
    const confirm = confirmPayment(orders, () => now);

    await confirm.execute({ orderId: "order-1", actorId: "admin-1" });

    expect(orders.confirmations).toEqual([{ orderId: "order-1", actorId: "admin-1", at: now }]);
  });

  describe("rota do cliente (ownerId)", () => {
    it("o dono confirma o próprio pedido, em nome dele", async () => {
      const now = minutesAfter(CREATED_AT, 10);
      const orders = new InMemoryOrderRepository([awaitingOrder()]);
      const confirm = confirmPayment(orders, () => now);

      await confirm.execute({ orderId: "order-1", actorId: "ana-id", ownerId: "ana-id" });

      expect(orders.confirmations).toEqual([{ orderId: "order-1", actorId: "ana-id", at: now }]);
      expect(emailsFor).toEqual(["order-1"]);
    });

    it("pedido de outro cliente responde não encontrado e não confirma, expira nem manda e-mail", async () => {
      const now = minutesAfter(CREATED_AT, 31);
      const orders = new InMemoryOrderRepository([awaitingOrder()]);
      const confirm = confirmPayment(orders, () => now);

      await expect(
        confirm.execute({ orderId: "order-1", actorId: "bruno-id", ownerId: "bruno-id" }),
      ).rejects.toBeInstanceOf(NotFoundError);

      expect(orders.confirmations).toEqual([]);
      expect(orders.cancellations).toEqual([]);
      expect(emailsFor).toEqual([]);
    });

    it("o dono repetir em pedido já pago responde sem erro e sem confirmar nem mandar e-mail de novo", async () => {
      const orders = new InMemoryOrderRepository([awaitingOrder({ status: "pago" })]);
      const confirm = confirmPayment(orders, () => minutesAfter(CREATED_AT, 10));

      await expect(
        confirm.execute({ orderId: "order-1", actorId: "ana-id", ownerId: "ana-id" }),
      ).resolves.toEqual({ emailEnviado: false });

      expect(orders.confirmations).toEqual([]);
      expect(emailsFor).toEqual([]);
    });

    it("pedido pago há mais de 30 minutos (validade já passada) também responde sem erro, sem expirar nada", async () => {
      const orders = new InMemoryOrderRepository([awaitingOrder({ status: "pago" })]);
      const confirm = confirmPayment(orders, () => minutesAfter(CREATED_AT, 90));

      await expect(
        confirm.execute({ orderId: "order-1", actorId: "ana-id", ownerId: "ana-id" }),
      ).resolves.toEqual({ emailEnviado: false });

      expect(orders.cancellations).toEqual([]);
    });

    it.each(["em-preparo", "saiu-para-entrega", "entregue", "cancelado"] as const)(
      "o dono em pedido %s recebe conflito",
      async (status) => {
        const orders = new InMemoryOrderRepository([awaitingOrder({ status })]);
        const confirm = confirmPayment(orders, () => minutesAfter(CREATED_AT, 10));

        await expect(
          confirm.execute({ orderId: "order-1", actorId: "ana-id", ownerId: "ana-id" }),
        ).rejects.toBeInstanceOf(PaymentNotConfirmableError);
      },
    );

    it("o admin repetir em pedido já pago segue recebendo conflito", async () => {
      const orders = new InMemoryOrderRepository([awaitingOrder({ status: "pago" })]);
      const confirm = confirmPayment(orders, () => minutesAfter(CREATED_AT, 10));

      await expect(
        confirm.execute({ orderId: "order-1", actorId: "admin-1" }),
      ).rejects.toBeInstanceOf(PaymentNotConfirmableError);
    });

    it("sem ownerId (rota do admin) o pedido de qualquer cliente é confirmado", async () => {
      const orders = new InMemoryOrderRepository([awaitingOrder()]);
      const confirm = confirmPayment(orders, () => minutesAfter(CREATED_AT, 10));

      await confirm.execute({ orderId: "order-1", actorId: "admin-1" });

      expect(orders.confirmations).toHaveLength(1);
    });
  });

  it("com a validade vencida há 1 minuto expira o pedido em vez de confirmar e responde conflito", async () => {
    const now = minutesAfter(CREATED_AT, 31);
    const orders = new InMemoryOrderRepository([awaitingOrder()]);
    const confirm = confirmPayment(orders, () => now);

    await expect(
      confirm.execute({ orderId: "order-1", actorId: "admin-1" }),
    ).rejects.toBeInstanceOf(OrderExpiredError);

    expect(orders.confirmations).toEqual([]);
    expect(orders.cancellations).toEqual([
      { orderId: "order-1", reason: "pagamento não concluído", at: now },
    ]);
  });

  it("pedido inexistente responde não encontrado e não confirma nada", async () => {
    const orders = new InMemoryOrderRepository([]);
    const confirm = confirmPayment(orders, () => CREATED_AT);

    await expect(
      confirm.execute({ orderId: "order-9", actorId: "admin-1" }),
    ).rejects.toBeInstanceOf(NotFoundError);

    expect(orders.confirmations).toEqual([]);
  });

  it.each(["pago", "em-preparo", "cancelado"] as const)(
    "pedido já %s responde conflito e não confirma de novo",
    async (status) => {
      const orders = new InMemoryOrderRepository([awaitingOrder({ status })]);
      const confirm = confirmPayment(orders, () => minutesAfter(CREATED_AT, 10));

      await expect(
        confirm.execute({ orderId: "order-1", actorId: "admin-1" }),
      ).rejects.toBeInstanceOf(PaymentNotConfirmableError);

      expect(orders.confirmations).toEqual([]);
    },
  );

  it.each([true, false])(
    "depois de confirmar, pede o e-mail e devolve se ele saiu (%s)",
    async (sent) => {
      const orders = new InMemoryOrderRepository([awaitingOrder()]);
      const confirm = confirmPayment(orders, () => minutesAfter(CREATED_AT, 10), sent);

      const result = await confirm.execute({ orderId: "order-1", actorId: "admin-1" });

      expect(result).toEqual({ emailEnviado: sent });
      expect(emailsFor).toEqual(["order-1"]);
    },
  );

  it("quem perde a corrida (409) não dispara e-mail", async () => {
    const orders = new InMemoryOrderRepository([awaitingOrder({ status: "pago" })]);
    const confirm = confirmPayment(orders, () => minutesAfter(CREATED_AT, 10));

    await expect(
      confirm.execute({ orderId: "order-1", actorId: "admin-1" }),
    ).rejects.toBeInstanceOf(PaymentNotConfirmableError);

    expect(emailsFor).toEqual([]);
  });
});
