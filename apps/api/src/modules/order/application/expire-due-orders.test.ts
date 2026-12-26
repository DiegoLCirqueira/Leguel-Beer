import { describe, expect, it } from "vitest";
import type { OrderRepository } from "../domain/order-repository.js";
import { ExpireDueOrders } from "./expire-due-orders.js";

const NOW = new Date("2026-11-14T10:31:00.000Z");

function repositoryWithDueOrders(
  dueIds: string[],
): OrderRepository & { askedAt: Date[]; limits: number[]; failed: string[] } {
  const askedAt: Date[] = [];
  const limits: number[] = [];
  const failed: string[] = [];
  return {
    askedAt,
    limits,
    failed,
    async findDueOrderIds(at: Date, limit: number) {
      askedAt.push(at);
      limits.push(limit);
      return dueIds;
    },
    async findForExpiration() {
      return null;
    },
    async cancelIfAwaitingPayment() {
      return false;
    },
    async confirmPaymentIfAwaiting() {
      return false;
    },
    async recordExpirationFailure(orderId: string) {
      failed.push(orderId);
    },
  };
}

describe("ExpireDueOrders", () => {
  it("expira cada pedido aguardando pagamento vencido no instante do relógio", async () => {
    const orders = repositoryWithDueOrders(["order-1", "order-2"]);
    const expired: string[] = [];
    const expire = new ExpireDueOrders(
      orders,
      {
        execute: async (orderId: string) => {
          expired.push(orderId);
          return true;
        },
      },
      () => NOW,
    );

    await expire.execute();

    expect(orders.askedAt).toEqual([NOW]);
    expect(expired).toEqual(["order-1", "order-2"]);
  });

  it("segue a varredura quando um pedido falha e devolve as falhas", async () => {
    const orders = repositoryWithDueOrders(["order-1", "order-2", "order-3"]);
    const expired: string[] = [];
    const boom = new Error("falha no pedido 2");
    const expire = new ExpireDueOrders(
      orders,
      {
        execute: async (orderId: string) => {
          if (orderId === "order-2") throw boom;
          expired.push(orderId);
          return true;
        },
      },
      () => NOW,
    );

    const result = await expire.execute();

    expect(expired).toEqual(["order-1", "order-3"]);
    expect(result).toEqual({
      expired: 2,
      processed: 3,
      failures: [{ orderId: "order-2", error: boom }],
    });
  });

  it("conta como expirado só o pedido que mudou de fato: o que outro disparo já cancelou ou que foi pago no limite não entra", async () => {
    const orders = repositoryWithDueOrders(["order-1", "order-2", "order-3"]);
    const expire = new ExpireDueOrders(
      orders,
      { execute: async (orderId: string) => orderId === "order-2" },
      () => NOW,
    );

    expect(await expire.execute()).toEqual({ expired: 1, processed: 3, failures: [] });
  });

  it("pede ao repositório no máximo 100 pedidos por varredura; o resto fica para o próximo disparo", async () => {
    const orders = repositoryWithDueOrders([]);
    const expire = new ExpireDueOrders(orders, { execute: async () => true }, () => NOW);

    await expire.execute();

    expect(orders.limits).toEqual([100]);
  });

  it("conta a falha de cada pedido que não expirou, para ele ir para o fim da próxima varredura", async () => {
    const orders = repositoryWithDueOrders(["order-1", "order-2"]);
    const expire = new ExpireDueOrders(
      orders,
      {
        execute: async (orderId: string) => {
          if (orderId === "order-1") throw new Error("falha");
          return true;
        },
      },
      () => NOW,
    );

    await expire.execute();

    expect(orders.failed).toEqual(["order-1"]);
  });

  it("segue a varredura mesmo quando contar a falha também falha", async () => {
    const orders = repositoryWithDueOrders(["order-1", "order-2"]);
    orders.recordExpirationFailure = async () => {
      throw new Error("banco fora");
    };
    const expired: string[] = [];
    const expire = new ExpireDueOrders(
      orders,
      {
        execute: async (orderId: string) => {
          if (orderId === "order-1") throw new Error("falha");
          expired.push(orderId);
          return true;
        },
      },
      () => NOW,
    );

    const result = await expire.execute();

    expect(expired).toEqual(["order-2"]);
    expect(result.failures.map((failure) => failure.orderId)).toEqual(["order-1"]);
  });

  it("conta os pedidos processados, inclusive os que o uso já tinha cancelado (não contam como expirados)", async () => {
    const orders = repositoryWithDueOrders(["order-1", "order-2", "order-3"]);
    const expire = new ExpireDueOrders(
      orders,
      { execute: async (orderId: string) => orderId !== "order-2" },
      () => NOW,
    );

    expect(await expire.execute()).toEqual({ expired: 2, processed: 3, failures: [] });
  });
});
