import type { PrismaService } from "../../../common/prisma/prisma.service.js";
import { SEED_CATEGORIES } from "./seed-catalog-data.js";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

function isLocal(url: string): boolean {
  try {
    return LOCAL_HOSTS.has(new URL(url).hostname);
  } catch {
    return false;
  }
}

/**
 * Seed de desenvolvimento do catálogo: 4 categorias e 16 cervejas. Idempotente: casa por `slug`, reaplica
 * os dados do seed (a fonte dos dados de desenvolvimento) e remove as cervejas de outros slugs, para o
 * banco local ficar com exatamente as do seed. Só toca categorias e cervejas; contas e perfis não são lidos nem alterados.
 */
export async function seedCatalog(
  prisma: PrismaService,
  env: { DATABASE_URL?: string | undefined } = process.env,
): Promise<void> {
  if (!env.DATABASE_URL) {
    throw new Error(
      "O seed do catálogo exige DATABASE_URL: sem ela não dá para saber que o banco é local",
    );
  }
  if (!isLocal(env.DATABASE_URL)) {
    throw new Error("O seed do catálogo só roda contra o banco local: DATABASE_URL não é local");
  }
  const slugs = SEED_CATEGORIES.flatMap((category) => category.beers.map((beer) => beer.slug));
  await prisma.$transaction(async (tx) => {
    await tx.beer.deleteMany({ where: { slug: { notIn: slugs } } });
    await upsertCatalog(tx);
  });
}

/** Miolo do seed: só cria/atualiza (upsert por `slug`) as categorias e cervejas do seed; nunca apaga. */
export async function upsertCatalog(db: Pick<PrismaService, "category" | "beer">): Promise<void> {
  for (const { beers, ...category } of SEED_CATEGORIES) {
    const { id: categoryId } = await db.category.upsert({
      where: { slug: category.slug },
      create: category,
      update: category,
    });
    for (const beer of beers) {
      const data = { ...beer, categoryId };
      await db.beer.upsert({ where: { slug: beer.slug }, create: data, update: data });
    }
  }
}

/**
 * Seed de produção do catálogo: só CRIA o que falta. Cerveja que já existe (por `slug`) fica como está, porque
 * estoque, preço, ativo e textos passam a ser do admin; reaplicar o seed os zeraria e quebraria a invariante
 * `stock = soma de stock_movements`. Cada cerveja criada com estoque ganha o movimento "Saldo inicial".
 * Categorias existentes também ficam intactas. Nunca apaga.
 */
export async function createMissingCatalog(
  db: Pick<PrismaService, "category" | "beer" | "stockMovement">,
): Promise<void> {
  for (const { beers, ...category } of SEED_CATEGORIES) {
    const { id: categoryId } = await db.category.upsert({
      where: { slug: category.slug },
      create: category,
      update: {},
    });
    for (const beer of beers) {
      const existing = await db.beer.findUnique({
        where: { slug: beer.slug },
        select: { id: true },
      });
      if (existing) continue;
      const created = await db.beer.create({ data: { ...beer, categoryId } });
      if (created.stock > 0) {
        await db.stockMovement.create({
          data: {
            beerId: created.id,
            type: "ENTRY",
            quantity: created.stock,
            reason: "Saldo inicial",
            balanceAfter: created.stock,
          },
        });
      }
    }
  }
}
