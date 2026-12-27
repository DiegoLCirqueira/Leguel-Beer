import { gerarSlug, type CriarCategoria, type EditarCategoria } from "@leguele/shared";
import type { PrismaService } from "../../../common/prisma/prisma.service.js";
import type { Prisma } from "../../../generated/prisma/client.js";
import {
  CategoryHasBeersError,
  CategoryNameTakenError,
  type AdminCategory,
  type AdminCategoryRepository,
} from "../domain/admin-category.js";

type Tx = Prisma.TransactionClient;

/**
 * Serializa as gravações de categoria (o nome único sem diferenciar maiúsculas e o slug único não
 * têm índice que decida a corrida do nome). Ordem de travas: esta, depois a linha da categoria.
 */
async function lockWrites(tx: Tx): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('admin-categories'))`;
}

async function ensureNameFree(tx: Tx, name: string, exceptId?: string): Promise<void> {
  const clash = await tx.category.findFirst({
    where: {
      name: { equals: name, mode: "insensitive" },
      ...(exceptId ? { NOT: { id: exceptId } } : {}),
    },
    select: { id: true },
  });
  if (clash) throw new CategoryNameTakenError();
}

async function counts(tx: Tx, id: string): Promise<{ total: number; active: number }> {
  const [total, active] = await Promise.all([
    tx.beer.count({ where: { categoryId: id } }),
    tx.beer.count({ where: { categoryId: id, active: true } }),
  ]);
  return { total, active };
}

export class PrismaAdminCategoryRepository implements AdminCategoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(): Promise<AdminCategory[]> {
    const [rows, active] = await Promise.all([
      this.prisma.category.findMany({
        orderBy: [{ order: "asc" }, { name: "asc" }],
        include: { _count: { select: { beers: true } } },
      }),
      this.prisma.beer.groupBy({
        by: ["categoryId"],
        where: { active: true },
        _count: { _all: true },
      }),
    ]);
    const activeBy = new Map(active.map((row) => [row.categoryId, row._count._all]));
    return rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      order: row.order,
      beerCount: row._count.beers,
      activeBeerCount: activeBy.get(row.id) ?? 0,
    }));
  }

  create(input: CriarCategoria): Promise<AdminCategory> {
    return this.prisma.$transaction(async (tx) => {
      await lockWrites(tx);
      await ensureNameFree(tx, input.nome);
      const slugs = (await tx.category.findMany({ select: { slug: true } })).map((c) => c.slug);
      const last = await tx.category.aggregate({ _max: { order: true } });
      const created = await tx.category.create({
        data: {
          slug: gerarSlug(input.nome, slugs),
          name: input.nome,
          order: input.ordem ?? (last._max.order ?? 0) + 1,
        },
      });
      return {
        id: created.id,
        slug: created.slug,
        name: created.name,
        order: created.order,
        beerCount: 0,
        activeBeerCount: 0,
      };
    });
  }

  update(id: string, input: EditarCategoria): Promise<AdminCategory | null> {
    return this.prisma.$transaction(async (tx) => {
      await lockWrites(tx);
      const current = await tx.category.findUnique({ where: { id } });
      if (!current) return null;
      if (input.nome !== undefined) await ensureNameFree(tx, input.nome, id);
      // O slug fica de fora de propósito: o catálogo público e o seed o usam.
      const updated = await tx.category.update({
        where: { id },
        data: {
          ...(input.nome !== undefined ? { name: input.nome } : {}),
          ...(input.ordem !== undefined ? { order: input.ordem } : {}),
        },
      });
      const { total, active } = await counts(tx, id);
      return {
        id: updated.id,
        slug: updated.slug,
        name: updated.name,
        order: updated.order,
        beerCount: total,
        activeBeerCount: active,
      };
    });
  }

  remove(id: string): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      await lockWrites(tx);
      // A linha fica travada: um cadastro de cerveja em curso nesta categoria termina antes da contagem.
      const rows = await tx.$queryRaw<{ name: string }[]>`
        SELECT name FROM categories WHERE id = ${id}::uuid FOR UPDATE`;
      const category = rows[0];
      if (!category) return false;
      const { total } = await counts(tx, id);
      if (total > 0) throw new CategoryHasBeersError(category.name, total);
      await tx.category.delete({ where: { id } });
      return true;
    });
  }
}
