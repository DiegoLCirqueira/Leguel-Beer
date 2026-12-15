import { pedidoVencido, type PedidoDoCliente } from "@leguele/shared";
import { NotFoundError } from "../../../common/errors/not-found-error.js";
import type { OrderReader } from "../domain/order-reader.js";
import { orderDetailResponse } from "./order-detail-response.js";
import type { OrderExpirer } from "./expire-due-orders.js";

export interface GetMyOrderInput {
  ownerId: string;
  orderId: string;
}

/** Um pedido do cliente da sessão, com itens, endereço de entrega e histórico de status. */
export class GetMyOrder {
  constructor(
    private readonly reader: OrderReader,
    private readonly expiration: OrderExpirer,
    private readonly now: () => Date,
    /** Falha ao expirar o pedido: ele é devolvido como está. */
    private readonly onExpirationFailure: (failure: { orderId: string; error: unknown }) => void,
  ) {}

  async execute(input: GetMyOrderInput): Promise<PedidoDoCliente> {
    const found = await this.reader.findOwned(input.ownerId, input.orderId);
    if (!found) throw new NotFoundError();
    // Vencido, o pedido cancela na própria requisição, sem esperar o cron diário.
    const expired =
      found.status === "aguardando-pagamento" && pedidoVencido(found.expiresAt, this.now());
    if (expired) {
      try {
        await this.expiration.execute(found.id);
      } catch (error) {
        this.onExpirationFailure({ orderId: found.id, error });
      }
    }
    const order = expired ? await this.reader.findOwned(input.ownerId, input.orderId) : found;
    if (!order) throw new NotFoundError();
    return orderDetailResponse(order);
  }
}
