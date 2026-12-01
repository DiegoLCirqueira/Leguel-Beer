export interface AdminSummary {
  /** Cervejas ativas com o disponível (físico menos reservas válidas) igual ou abaixo do mínimo. */
  lowStockBeers: number;
  /** Pedidos "Pago", ainda sem preparo iniciado. */
  paidOrdersAwaitingPreparation: number;
  /** Pedidos criados hoje (dia de Maceió), de qualquer status. */
  ordersToday: number;
  /** Soma, em centavos, dos totais de hoje em Pago, Em preparo, Saiu para entrega e Entregue. */
  revenueTodayCents: number;
}

export interface AdminSummaryReader {
  read(at: Date): Promise<AdminSummary>;
}
