import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { PrismaService } from "../prisma/prisma.service.js";
import { SEED_CATEGORIES } from "../../modules/catalog/infrastructure/seed-catalog-data.js";
import { resetDatabase } from "../testing/database.js";
import { seedProducao } from "./seed-producao.js";

const ENV = {
  CONFIRMO_SEED_PRODUCAO: "sim",
  DATABASE_URL: "postgresql://u:p@aws-0-sa-east-1.pooler.supabase.com:6543/postgres",
};

describe("seedProducao (banco real)", () => {
  const prisma = new PrismaService();

  beforeEach(async () => {
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await prisma.onModuleDestroy();
  });

  async function invariantViolations() {
    const beers = await prisma.beer.findMany({ include: { stockMovements: true } });
    return beers.filter(
      (b) => b.stock !== b.stockMovements.reduce((total, m) => total + m.quantity, 0),
    );
  }

  it("na primeira vez cria as cervejas com o 'Saldo inicial' igual ao estoque (invariante)", async () => {
    await seedProducao(prisma, ENV);

    expect(await prisma.beer.count()).toBe(16);
    expect(await prisma.category.count()).toBe(4);
    expect(await invariantViolations()).toEqual([]);
    const movement = await prisma.stockMovement.findFirstOrThrow({ include: { beer: true } });
    expect(movement).toMatchObject({ type: "ENTRY", reason: "Saldo inicial", actorId: null });
    expect(movement.quantity).toBe(movement.beer.stock);
    expect(movement.balanceAfter).toBe(movement.beer.stock);
  });

  it("rodar de novo não altera estoque, preço, ativo nem textos já mudados pelo admin e a invariante segue", async () => {
    await seedProducao(prisma, ENV);
    const alvo = await prisma.beer.findFirstOrThrow({ orderBy: { slug: "asc" } });
    await prisma.$transaction([
      prisma.beer.update({
        where: { id: alvo.id },
        data: {
          stock: alvo.stock + 7,
          priceCents: 9999,
          active: false,
          featured: !alvo.featured,
          name: "Nome do admin",
          minStock: 1,
        },
      }),
      prisma.stockMovement.create({
        data: {
          beerId: alvo.id,
          type: "ENTRY",
          quantity: 7,
          reason: "Entrada",
          balanceAfter: alvo.stock + 7,
        },
      }),
    ]);

    await seedProducao(prisma, ENV);

    const depois = await prisma.beer.findUniqueOrThrow({ where: { id: alvo.id } });
    expect(depois).toMatchObject({
      stock: alvo.stock + 7,
      priceCents: 9999,
      active: false,
      featured: !alvo.featured,
      name: "Nome do admin",
      minStock: 1,
    });
    expect(await prisma.beer.count()).toBe(16);
    // Só a cerveja que nasce com estoque ganha "Saldo inicial", e uma única vez.
    const comEstoque = SEED_CATEGORIES.flatMap((c) => c.beers).filter((b) => b.stock > 0).length;
    expect(await prisma.stockMovement.count({ where: { reason: "Saldo inicial" } })).toBe(
      comEstoque,
    );
    expect(await invariantViolations()).toEqual([]);
  });

  it("não apaga cervejas fora do seed", async () => {
    await seedProducao(prisma, ENV);
    const categoria = await prisma.category.findFirstOrThrow();
    await prisma.beer.create({
      data: {
        slug: "extra",
        name: "Extra",
        style: "IPA",
        categoryId: categoria.id,
        abv: 5,
        ibu: 30,
        volumeMl: 355,
        priceCents: 1000,
      },
    });

    await seedProducao(prisma, ENV);

    expect(await prisma.beer.count()).toBe(17);
  });
});
