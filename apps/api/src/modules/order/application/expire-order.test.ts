import { describe, expect, it } from "vitest";
import type { ExpirableOrder, OrderRepository } from "../domain/order-repository.js";
import { ExpireOrder } from "./expire-order.js";

const CREATED_AT = new Date("2026-11-14T10:00:00.000Z");

function minutesAfter(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000);
}

class InMemoryOrderRepository implements OrderRepository {
  cancellations: { orderId: string; reason: string; at: Date }[] = [];

  constructor(private readonly orders: ExpirableOrder[]) {}

  async findDueOrderIds(): Promise<string[]> {
    return [];
  }

  async findForExpiration(orderId: string): Promise<ExpirableOrder | null> {
    return this.orders.find((order) => order.id === orderId) ?? null;
  }

  async cancelIfAwaitingPayment(orderId: string, reason: string, at: Date): Promise<boolean> {
    const order = this.orders.find((candidate) => candidate.id === orderId);
    if (!order || order.status !== "aguardando-pagamento") return false;
    order.status = "cancelado";
    this.cancellations.push({ orderId, reason, at });
    return true;
  }

  async recordExpirationFailure(): Promise<void> {}

  async confirmPaymentIfAwaiting(): Promise<boolean> {
    return false;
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

describe("ExpireOrder", () => {
  it("cancela o pedido aguardando pagamento vencido há 31 minutos com o motivo 'pagamento não concluído'", async () => {
    const now = minutesAfter(CREATED_AT, 31);
    const orders = new InMemoryOrderRepository([awaitingOrder()]);
    const expire = new ExpireOrder(orders, () => now);

    await expire.execute("order-1");

    expect(orders.cancellations).toEqual([
      { orderId: "order-1", reason: "pagamento não concluído", at: now },
    ]);
  });

  it("não muda o pedido ainda dentro da validade, 10 minutos depois de criado", async () => {
    const orders = new InMemoryOrderRepository([awaitingOrder()]);
    const expire = new ExpireOrder(orders, () => minutesAfter(CREATED_AT, 10));

    await expire.execute("order-1");

    expect(orders.cancellations).toEqual([]);
  });

  it.each(["pago", "cancelado"] as const)("não muda o pedido já %s", async (status) => {
    const orders = new InMemoryOrderRepository([awaitingOrder({ status })]);
    const expire = new ExpireOrder(orders, () => minutesAfter(CREATED_AT, 31));

    await expire.execute("order-1");

    expect(orders.cancellations).toEqual([]);
  });

  it("cancela no instante exato do vencimento (30:00) e não 1 ms antes", async () => {
    const limite = minutesAfter(CREATED_AT, 30);
    const noLimite = new InMemoryOrderRepository([awaitingOrder()]);
    await new ExpireOrder(noLimite, () => limite).execute("order-1");
    const antes = new InMemoryOrderRepository([awaitingOrder()]);
    await new ExpireOrder(antes, () => new Date(limite.getTime() - 1)).execute("order-1");

    expect(noLimite.cancellations).toHaveLength(1);
    expect(antes.cancellations).toEqual([]);
  });

  it("pedido que não existe mais não vira erro nem cancelamento", async () => {
    const orders = new InMemoryOrderRepository([]);

    await expect(
      new ExpireOrder(orders, () => minutesAfter(CREATED_AT, 31)).execute("sumiu"),
    ).resolves.toBe(false);
    expect(orders.cancellations).toEqual([]);
  });

  it("devolve se o pedido mudou: true ao cancelar, false quando não era para cancelar", async () => {
    const now = minutesAfter(CREATED_AT, 31);
    const vencido = new ExpireOrder(new InMemoryOrderRepository([awaitingOrder()]), () => now);
    const noPrazo = new ExpireOrder(new InMemoryOrderRepository([awaitingOrder()]), () =>
      minutesAfter(CREATED_AT, 10),
    );
    const pago = new ExpireOrder(
      new InMemoryOrderRepository([awaitingOrder({ status: "pago" })]),
      () => now,
    );
    const sumido = new ExpireOrder(new InMemoryOrderRepository([]), () => now);

    expect([
      await vencido.execute("order-1"),
      await noPrazo.execute("order-1"),
      await pago.execute("order-1"),
      await sumido.execute("order-1"),
    ]).toEqual([true, false, false, false]);
  });

  it("devolve false quando outro disparo cancelou o pedido entre a leitura e a escrita", async () => {
    const orders = new InMemoryOrderRepository([awaitingOrder()]);
    orders.cancelIfAwaitingPayment = async () => false;

    const result = await new ExpireOrder(orders, () => minutesAfter(CREATED_AT, 31)).execute(
      "order-1",
    );

    expect(result).toBe(false);
  });
});
