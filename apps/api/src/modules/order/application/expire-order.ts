import { pedidoVencido } from "@leguele/shared";
import type { OrderRepository } from "../domain/order-repository.js";

export const EXPIRATION_REASON = "pagamento não concluído";

/** O pagamento é só visual ([[ADR-020-aviso-de-portfolio-no-pagamento]]): vencido, o pedido só cancela. */
export class ExpireOrder {
  constructor(
    private readonly orders: OrderRepository,
    private readonly now: () => Date,
  ) {}

  /** Devolve se o pedido foi cancelado agora (false: já não aguardava, estava no prazo ou outro disparo se adiantou). */
  async execute(orderId: string): Promise<boolean> {
    const order = await this.orders.findForExpiration(orderId);
    // Só quem ainda aguarda pagamento expira; pago ou cancelado fica como está.
    if (!order || order.status !== "aguardando-pagamento") return false;

    const at = this.now();
    if (!pedidoVencido(order.expiresAt, at)) return false;

    return this.orders.cancelIfAwaitingPayment(orderId, EXPIRATION_REASON, at);
  }
}
