import { pedidoVencido } from "@leguele/shared";
import { NotFoundError } from "../../../common/errors/not-found-error.js";
import { OrderExpiredError, PaymentNotConfirmableError } from "../domain/order-errors.js";
import type { OrderOwnerLookup } from "../domain/order-owner-lookup.js";
import type { OrderRepository } from "../domain/order-repository.js";
import type { OrderExpirer } from "./expire-due-orders.js";

export interface ConfirmPaymentInput {
  orderId: string;
  /** Quem tocou em "Confirmar pagamento": o admin ou o cliente dono do pedido. */
  actorId: string;
  /**
   * Presente na rota do cliente: o pedido tem que ser desta conta, senão "não encontrado" (igual a um
   * id inexistente, sem expirar nem tocar no pedido alheio). Ausente na rota do admin.
   */
  ownerId?: string;
}

export interface ConfirmPaymentResult {
  /** `false` quando o e-mail ao cliente não saiu (falha do provedor ou adaptador de desenvolvimento). */
  emailEnviado: boolean;
}

export interface ConfirmationEmailSender {
  execute(orderId: string): Promise<boolean>;
}

/** O pagamento é só visual ([[ADR-020-aviso-de-portfolio-no-pagamento]]): o admin ou o dono do pedido confirma. */
export class ConfirmPayment {
  constructor(
    private readonly orders: OrderRepository,
    private readonly expiration: OrderExpirer,
    private readonly now: () => Date,
    private readonly confirmationEmail: ConfirmationEmailSender,
    private readonly owners: OrderOwnerLookup,
  ) {}

  async execute(input: ConfirmPaymentInput): Promise<ConfirmPaymentResult> {
    if (
      input.ownerId !== undefined &&
      !(await this.owners.isOwnedBy(input.orderId, input.ownerId))
    ) {
      throw new NotFoundError();
    }
    const order = await this.orders.findForExpiration(input.orderId);
    if (!order) throw new NotFoundError();
    // Rota do cliente: repetir em pedido já pago é idempotente (200, sem baixa, histórico nem e-mail novos).
    // Em preparo, Saiu, Entregue e Cancelado seguem como conflito. A rota do admin não muda.
    if (input.ownerId !== undefined && order.status === "pago") return { emailEnviado: false };
    if (pedidoVencido(order.expiresAt, this.now())) {
      // Vencido, o pedido expira (mesmo caso de uso da checagem no uso) e o admin recebe conflito.
      await this.expiration.execute(input.orderId);
      throw new OrderExpiredError();
    }
    // O repositório decide a corrida: só quem ainda vê o pedido aguardando pagamento confirma.
    const confirmed = await this.orders.confirmPaymentIfAwaiting(
      input.orderId,
      input.actorId,
      this.now(),
    );
    if (!confirmed) {
      // Perdeu a corrida para outro toque do mesmo dono: se o pedido já está pago, é a mesma confirmação.
      if (input.ownerId !== undefined) {
        const now = await this.orders.findForExpiration(input.orderId);
        if (now?.status === "pago") return { emailEnviado: false };
      }
      throw new PaymentNotConfirmableError();
    }
    // Fora da transação e depois do "Pago": o e-mail nunca desfaz a confirmação.
    return { emailEnviado: await this.confirmationEmail.execute(input.orderId) };
  }
}
