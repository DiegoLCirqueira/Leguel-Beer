import type { FilaDePedidosDoAdmin, StatusDoPedido } from "@leguele/shared";
import { ValidationError } from "../../../common/errors/validation-error.js";
import type { AdminOrderReader } from "../domain/admin-order-reader.js";
import { decodeOrderCursor, encodeOrderCursor } from "../domain/order-cursor.js";

export interface ListAdminOrdersInput {
  cursor?: string;
  /** Só os pedidos neste status; sem ele, todos. */
  status?: StatusDoPedido;
  limit: number;
}

/** A fila de pedidos do admin: de todos os clientes, do mais recente ao mais antigo, só com o bairro. */
export class ListAdminOrders {
  constructor(private readonly reader: AdminOrderReader) {}

  async execute(input: ListAdminOrdersInput): Promise<FilaDePedidosDoAdmin> {
    const after = input.cursor ? decodeOrderCursor(input.cursor) : null;
    if (input.cursor && !after) {
      throw new ValidationError([{ field: "cursor", message: "Cursor inválido." }]);
    }
    // Uma a mais que a página: se ela vier, existe próxima página.
    const rows = await this.reader.list({
      after,
      limit: input.limit + 1,
      ...(input.status ? { status: input.status } : {}),
    });
    const page = rows.slice(0, input.limit);
    const last = page[page.length - 1];
    return {
      pedidos: page.map((row) => ({
        id: row.id,
        numero: row.number,
        status: row.status,
        criadoEm: row.createdAt.toISOString(),
        totalCentavos: row.totalCents,
        bairro: row.district,
      })),
      proximoCursor:
        rows.length > input.limit && last
          ? encodeOrderCursor({ createdAt: last.createdAt, id: last.id })
          : null,
    };
  }
}
