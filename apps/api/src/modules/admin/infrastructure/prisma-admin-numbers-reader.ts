import { STATUS_DO_PEDIDO } from "@leguele/shared";
import type { PrismaService } from "../../../common/prisma/prisma.service.js";
import { ROW_BY_STATUS } from "../../order/infrastructure/prisma-order-repository.js";
import type { AdminNumbers, AdminNumbersReader } from "../domain/admin-numbers-reader.js";

export class PrismaAdminNumbersReader implements AdminNumbersReader {
  constructor(private readonly prisma: PrismaService) {}

  async read(at: Date, days: number): Promise<AdminNumbers> {
    const since = await this.startOfPeriod(at, days);
    const groups = await this.prisma.order.groupBy({
      by: ["status"],
      where: { createdAt: { gte: since, lte: at } },
      _count: { _all: true },
    });
    const topBeers = await this.topBeers(since, at);
    return {
      topBeers,
      byStatus: STATUS_DO_PEDIDO.map((status) => ({
        status,
        quantity: groups.find((g) => g.status === ROW_BY_STATUS[status])?._count._all ?? 0,
      })),
    };
  }

  private async topBeers(since: Date, at: Date): Promise<AdminNumbers["topBeers"]> {
    const rows = await this.prisma.$queryRaw<{ beerId: string; name: string; units: bigint }[]>`
      SELECT b.id::text AS "beerId", b.name, SUM(i.quantity) AS units
      FROM order_items i
      JOIN orders o ON o.id = i.order_id
      JOIN beers b ON b.id = i.beer_id
      WHERE o.created_at >= ${since} AND o.created_at <= ${at}
        AND o.status IN ('PAID', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED')
      GROUP BY b.id
      ORDER BY units DESC, b.name ASC, b.id ASC
      LIMIT 5`;
    return rows.map((row) => ({ ...row, units: Number(row.units) }));
  }

  /** 00:00 de Maceió (não do servidor) do primeiro dia do período. */
  private async startOfPeriod(at: Date, days: number): Promise<Date> {
    const [row] = await this.prisma.$queryRaw<{ since: Date }[]>`
      SELECT (date_trunc('day', ${at}::timestamptz AT TIME ZONE 'America/Maceio')
        - make_interval(days => ${days - 1}::int)) AT TIME ZONE 'America/Maceio' AS since`;
    return row!.since;
  }
}
