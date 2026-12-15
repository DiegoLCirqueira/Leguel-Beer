import type { StatusDoPedido } from "@leguele/shared";
import type { OrderCursor, OrderDetailRow } from "./order-reader.js";

/** Uma linha da fila do admin: nunca nome, telefone nem endereço completo, só o bairro. */
export interface AdminOrderListRow {
  id: string;
  number: string;
  status: StatusDoPedido;
  createdAt: Date;
  totalCents: number;
  /** Nulo na retirada. */
  district: string | null;
}

/** O pedido para o admin: o do cliente mais o cliente mínimo e o motivo do cancelamento (interno). */
export interface AdminOrderDetailRow extends OrderDetailRow {
  customerName: string;
  customerPhone: string | null;
  cancelReason: string | null;
}

/** Leitura dos pedidos de todos os clientes, só para rotas de admin. */
export interface AdminOrderReader {
  /** Até `limit` pedidos, do mais recente ao mais antigo (desempate pelo id), depois do cursor. */
  list(page: {
    after: OrderCursor | null;
    limit: number;
    status?: StatusDoPedido;
  }): Promise<AdminOrderListRow[]>;

  /** Um pedido de qualquer cliente; `null` se não existe. */
  find(orderId: string): Promise<AdminOrderDetailRow | null>;
}
