import { createMissingCatalog } from "../../modules/catalog/infrastructure/seed-catalog.js";
import { SEED_CATEGORIES } from "../../modules/catalog/infrastructure/seed-catalog-data.js";
import { seedDeliverySettings } from "../../modules/delivery/infrastructure/seed-delivery-settings.js";
import type { PrismaService } from "../prisma/prisma.service.js";

type SeedProducaoEnv = {
  DATABASE_URL?: string | undefined;
  CONFIRMO_SEED_PRODUCAO?: string | undefined;
};

function isSupabasePooler(url: string): boolean {
  try {
    return new URL(url).hostname.endsWith(".pooler.supabase.com");
  } catch {
    return false;
  }
}

/** Exige a confirmação explícita e um DATABASE_URL de host do pooler do Supabase. Nunca cita a URL na mensagem. */
export function assertSeedProducaoEnv(env: SeedProducaoEnv): void {
  if (env.CONFIRMO_SEED_PRODUCAO !== "sim") {
    throw new Error("O seed de produção exige CONFIRMO_SEED_PRODUCAO=sim");
  }
  if (!env.DATABASE_URL) {
    throw new Error("O seed de produção exige DATABASE_URL");
  }
  if (!isSupabasePooler(env.DATABASE_URL)) {
    throw new Error(
      "O seed de produção só roda contra o pooler do Supabase (*.pooler.supabase.com): DATABASE_URL recusada",
    );
  }
}

/**
 * Seed explícito de produção: cria o que falta das categorias e cervejas do SEED_CATEGORIES (com o "Saldo
 * inicial" de estoque; o que já existe não é alterado) e da configuração de entrega (idem). Nunca apaga e não toca em admin nem contas.
 * Devolve só contagens.
 */
export async function seedProducao(prisma: PrismaService, env: SeedProducaoEnv = process.env) {
  assertSeedProducaoEnv(env);
  await prisma.$transaction(async (tx) => createMissingCatalog(tx));
  await seedDeliverySettings(prisma);
  return {
    categories: SEED_CATEGORIES.length,
    beers: SEED_CATEGORIES.reduce((total, category) => total + category.beers.length, 0),
    deliverySettings: 1,
  };
}
