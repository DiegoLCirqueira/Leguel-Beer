import type { PrismaService } from "../../../common/prisma/prisma.service.js";
import type { AdminSummary, AdminSummaryReader } from "../domain/admin-summary-reader.js";
import type { StockRepository } from "../domain/stock.js";

export class PrismaAdminSummaryReader implements AdminSummaryReader {
  constructor(
    private readonly prisma: PrismaService,
    /** A mesma consulta e a mesma regra do selo Baixo da tela de Estoque. */
    private readonly stock: StockRepository,
  ) {}

  async read(at: Date): Promise<AdminSummary> {
    const items = await this.stock.list(at);
    const paid = await this.prisma.order.count({ where: { status: "PAID" } });
    // "Hoje" é o dia de Maceió (America/Maceio), não o do servidor: a comparação é feita no banco.
    const [today] = await this.prisma.$queryRaw<{ orders: bigint; revenue: bigint }[]>`
      SELECT
        COUNT(*) AS orders,
        COALESCE(SUM(total_cents) FILTER (
          WHERE status IN ('PAID', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED')
        ), 0) AS revenue
      FROM orders
      WHERE (created_at AT TIME ZONE 'America/Maceio')::date
        = (${at}::timestamptz AT TIME ZONE 'America/Maceio')::date`;
    return {
      lowStockBeers: items.filter((item) => item.low).length,
      paidOrdersAwaitingPreparation: paid,
      ordersToday: Number(today?.orders ?? 0),
      revenueTodayCents: Number(today?.revenue ?? 0),
    };
  }
}
