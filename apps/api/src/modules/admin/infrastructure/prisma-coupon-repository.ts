import type { CreateCoupon } from "@leguele/shared";
import type { PrismaService } from "../../../common/prisma/prisma.service.js";
import type { Coupon as CouponRow } from "../../../generated/prisma/client.js";
import type { Coupon, CouponRepository } from "../domain/coupon-repository.js";

function toCoupon(row: CouponRow): Coupon {
  return {
    id: row.id,
    codigo: row.code,
    tipo: row.type === "PERCENT" ? "percentual" : "fixo",
    valor: row.value,
    validoAte: row.validUntil.toISOString().slice(0, 10),
    minimoCentavos: row.minSubtotalCents,
    limiteDeUsos: row.maxUses,
    usos: row.usedCount,
    ativo: row.active,
  };
}

export class PrismaCouponRepository implements CouponRepository {
  constructor(private readonly prisma: PrismaService) {}
  async list(): Promise<Coupon[]> {
    const rows = await this.prisma.coupon.findMany({
      orderBy: [{ createdAt: "desc" }, { code: "asc" }],
    });
    return rows.map(toCoupon);
  }
  async setActive(id: string, active: boolean): Promise<Coupon | null> {
    const result = await this.prisma.coupon.updateMany({ where: { id }, data: { active } });
    if (result.count === 0) return null;
    const row = await this.prisma.coupon.findUnique({ where: { id } });
    return row ? toCoupon(row) : null;
  }
  async create(input: CreateCoupon): Promise<Coupon | null> {
    const [row] = await this.prisma.coupon.createManyAndReturn({
      data: {
        code: input.codigo,
        type: input.tipo === "percentual" ? "PERCENT" : "FIXED",
        value: input.valor,
        validUntil: new Date(input.validoAte),
        minSubtotalCents: input.minimoCentavos ?? null,
        maxUses: input.limiteDeUsos ?? null,
      },
      skipDuplicates: true,
    });
    return row ? toCoupon(row) : null;
  }
}
