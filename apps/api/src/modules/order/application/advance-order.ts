import type { PedidoDoAdmin } from "@leguele/shared";
import { NotFoundError } from "../../../common/errors/not-found-error.js";
import type { AdminOrderReader } from "../domain/admin-order-reader.js";
import type { AdminOrderWriter } from "../domain/admin-order-writer.js";
import { OrderStatusConflictError } from "../domain/order-errors.js";
import { ADMIN_ADVANCES, type AdminAdvance } from "../domain/order-status-machine.js";
import type { GetAdminOrder } from "./get-admin-order.js";

export interface AdvanceOrderInput {
  orderId: string;
  action: AdminAdvance;
  /** O admin que tocou na ação: vai para o histórico do pedido. */
  actorId: string;
}

/** Avança o pedido um passo (iniciar preparo, saiu para entrega, entregue); qualquer outra origem é 409. */
export class AdvanceOrder {
  constructor(
    private readonly reader: Pick<AdminOrderReader, "find">,
    private readonly writer: Pick<AdminOrderWriter, "advanceStatus">,
    private readonly details: Pick<GetAdminOrder, "execute">,
    private readonly now: () => Date,
  ) {}

  async execute(input: AdvanceOrderInput): Promise<PedidoDoAdmin> {
    if (!(await this.reader.find(input.orderId))) throw new NotFoundError();
    // O repositório confere o status de origem na própria transação: quem perde a corrida recebe 409.
    const advanced = await this.writer.advanceStatus(
      input.orderId,
      ADMIN_ADVANCES[input.action],
      input.actorId,
      this.now(),
    );
    if (!advanced) throw new OrderStatusConflictError();
    return this.details.execute(input.orderId);
  }
}
