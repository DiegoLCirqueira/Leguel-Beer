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
    return {
      byStatus: STATUS_DO_PEDIDO.map((status) => ({
        status,
        quantity: groups.find((g) => g.status === ROW_BY_STATUS[status])?._count._all ?? 0,
      })),
    };
  }

  /** 00:00 de Maceió (não do servidor) do primeiro dia do período. */
  private async startOfPeriod(at: Date, days: number): Promise<Date> {
    const [row] = await this.prisma.$queryRaw<{ since: Date }[]>`
      SELECT (date_trunc('day', ${at}::timestamptz AT TIME ZONE 'America/Maceio')
        - make_interval(days => ${days - 1}::int)) AT TIME ZONE 'America/Maceio' AS since`;
    return row!.since;
  }
}
