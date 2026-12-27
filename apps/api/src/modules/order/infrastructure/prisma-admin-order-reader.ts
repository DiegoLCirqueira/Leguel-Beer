import type { StatusDoPedido } from "@leguele/shared";
import type { PrismaService } from "../../../common/prisma/prisma.service.js";
import type {
  AdminOrderDetailRow,
  AdminOrderListRow,
  AdminOrderReader,
} from "../domain/admin-order-reader.js";
import type { OrderCursor } from "../domain/order-reader.js";
import { ITEM_BEER_PRESENTATION, orderDetailRowOf } from "./prisma-order-reader.js";
import { ROW_BY_STATUS, STATUS_BY_ROW } from "./prisma-order-repository.js";

export class PrismaAdminOrderReader implements AdminOrderReader {
  constructor(private readonly prisma: PrismaService) {}

  async list(page: {
    after: OrderCursor | null;
    limit: number;
    status?: StatusDoPedido;
  }): Promise<AdminOrderListRow[]> {
    const after = page.after;
    const rows = await this.prisma.order.findMany({
      where: {
        ...(page.status ? { status: ROW_BY_STATUS[page.status] } : {}),
        ...(after
          ? {
              OR: [
                { createdAt: { lt: after.createdAt } },
                { createdAt: after.createdAt, id: { lt: after.id } },
              ],
            }
          : {}),
      },
      // O id desempata pedidos criados no mesmo instante: a ordem é total e estável.
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: page.limit,
      // Só o necessário da fila: nome, telefone e endereço completo nem são lidos (LGPD).
      select: {
        id: true,
        number: true,
        status: true,
        createdAt: true,
        totalCents: true,
        shipDistrict: true,
      },
    });
    return rows.map((row) => ({
      id: row.id,
      number: row.number,
      status: STATUS_BY_ROW[row.status],
      createdAt: row.createdAt,
      totalCents: row.totalCents,
      district: row.shipDistrict,
    }));
  }

  async find(orderId: string): Promise<AdminOrderDetailRow | null> {
    const row = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: {
          orderBy: [{ name: "asc" }, { id: "asc" }],
          include: { beer: ITEM_BEER_PRESENTATION },
        },
        statusHistory: { orderBy: [{ createdAt: "asc" }, { id: "asc" }] },
      },
    });
    if (!row) return null;
    return {
      ...orderDetailRowOf(row),
      customerName: row.customerName,
      customerPhone: row.customerPhone,
      cancelReason: row.cancelReason,
    };
  }
}
