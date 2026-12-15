import type { PedidoDoAdmin } from "@leguele/shared";
import { NotFoundError } from "../../../common/errors/not-found-error.js";
import type { AdminOrderWriter } from "../domain/admin-order-writer.js";
import { OrderStatusConflictError } from "../domain/order-errors.js";
import type { GetAdminOrder } from "./get-admin-order.js";

export interface CancelOrderInput {
  orderId: string;
  /** Motivo interno (já validado: 1 a 120 caracteres); o cliente nunca o vê. */
  reason: string;
  actorId: string;
}

/** Cancelamento do admin: só antes de sair para a entrega; os efeitos no estoque são do repositório. */
export class CancelOrder {
  constructor(
    private readonly writer: Pick<AdminOrderWriter, "cancelByAdmin">,
    private readonly details: Pick<GetAdminOrder, "execute">,
    private readonly now: () => Date,
  ) {}

  async execute(input: CancelOrderInput): Promise<PedidoDoAdmin> {
    const result = await this.writer.cancelByAdmin(
      input.orderId,
      input.reason,
      input.actorId,
      this.now(),
    );
    if (result === "not-found") throw new NotFoundError();
    if (result === "conflict") throw new OrderStatusConflictError();
    return this.details.execute(input.orderId);
  }
}
