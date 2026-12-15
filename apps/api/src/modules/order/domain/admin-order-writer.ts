import type { StatusDoPedido } from "@leguele/shared";

/** Mudanças de status feitas pelo admin; cada uma é uma transação que confere o status de origem. */
export interface AdminOrderWriter {
  /**
   * Avança o pedido de `advance.from` para `advance.to` só se ele ainda está em `from`, gravando quem
   * mudou e o status anterior no histórico, na mesma transação. Devolve se avançou: quem perde a
   * corrida (ou toca no status errado) recebe `false` e nada muda.
   */
  advanceStatus(
    orderId: string,
    advance: { readonly from: StatusDoPedido; readonly to: StatusDoPedido },
    actorId: string,
    at: Date,
  ): Promise<boolean>;

  /**
   * Cancelamento do admin com motivo. Só sai de aguardando pagamento, pago ou em preparo, olhando o
   * status com o pedido travado: em aguardando libera a reserva e descarta as baixas pendentes da
   * Geladeira (sem movimento de estoque); em pago e em preparo devolve o físico e grava o movimento
   * de cancelamento. Tudo na mesma transação do novo status e do histórico. `conflict` para os
   * demais status ou para quem perdeu a corrida; `not-found` se o pedido não existe.
   */
  cancelByAdmin(
    orderId: string,
    reason: string,
    actorId: string,
    at: Date,
  ): Promise<"cancelled" | "conflict" | "not-found">;
}
