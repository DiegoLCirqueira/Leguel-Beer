import type { PedidoDoAdmin } from "@leguele/shared";
import { NotFoundError } from "../../../common/errors/not-found-error.js";
import type { AdminOrderReader } from "../domain/admin-order-reader.js";
import { orderDetailResponse } from "./order-detail-response.js";

/** Um pedido de qualquer cliente para o admin: o do cliente mais o cliente mínimo e o motivo do cancelamento. */
export class GetAdminOrder {
  constructor(private readonly reader: AdminOrderReader) {}

  async execute(orderId: string): Promise<PedidoDoAdmin> {
    const order = await this.reader.find(orderId);
    if (!order) throw new NotFoundError();
    return {
      ...orderDetailResponse(order),
      cliente: {
        nome: order.customerName,
        ...(order.customerPhone ? { telefone: order.customerPhone } : {}),
      },
      ...(order.cancelReason ? { motivoDoCancelamento: order.cancelReason } : {}),
    };
  }
}
