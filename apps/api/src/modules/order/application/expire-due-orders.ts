import type { OrderRepository } from "../domain/order-repository.js";

export interface OrderExpirer {
  /** true quando este disparo cancelou o pedido. */
  execute(orderId: string): Promise<boolean>;
}

export interface ExpirationFailure {
  orderId: string;
  error: unknown;
}

export interface ExpireDueOrdersResult {
  /** Pedidos que esta varredura cancelou de fato. */
  expired: number;
  /** Pedidos vencidos que a varredura percorreu, inclusive os que o uso já tinha cancelado. */
  processed: number;
  failures: ExpirationFailure[];
}

/** Pedidos por varredura; o que passar disso fica para o próximo disparo do cron. */
export const DUE_ORDERS_BATCH_SIZE = 100;

/** Cron diário: expira os pedidos vencidos que a checagem no uso não pegou. */
export class ExpireDueOrders {
  constructor(
    private readonly orders: OrderRepository,
    private readonly expireOrder: OrderExpirer,
    private readonly now: () => Date,
  ) {}

  /** Um pedido que falha não interrompe a varredura: a falha volta no resultado e o resto segue. */
  async execute(): Promise<ExpireDueOrdersResult> {
    const failures: ExpirationFailure[] = [];
    let expired = 0;
    let processed = 0;
    for (const orderId of await this.orders.findDueOrderIds(this.now(), DUE_ORDERS_BATCH_SIZE)) {
      processed += 1;
      try {
        if (await this.expireOrder.execute(orderId)) expired += 1;
      } catch (error) {
        failures.push({ orderId, error });
        // Quem falha vai para o fim das próximas varreduras; contar a falha não pode parar a varredura.
        await this.orders.recordExpirationFailure(orderId).catch(() => undefined);
      }
    }
    return { expired, processed, failures };
  }
}
