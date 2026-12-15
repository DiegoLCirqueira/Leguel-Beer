// Seed EXPLÍCITO de produção (pnpm db:seed:producao): só upsert, nunca apaga, não toca em admin/contas.
// Exige CONFIRMO_SEED_PRODUCAO=sim e DATABASE_URL do pooler do Supabase. Imprime só contagens.
import { PrismaService } from "../src/common/prisma/prisma.service.js";
import { seedProducao } from "../src/common/seed/seed-producao.js";

const prisma = new PrismaService();
try {
  const counts = await seedProducao(prisma);
  console.log(
    `Seed de produção aplicado: ${counts.categories} categorias, ${counts.beers} cervejas, ${counts.deliverySettings} configuração de entrega.`,
  );
} finally {
  await prisma.onModuleDestroy();
}
