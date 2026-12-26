import { afterAll, describe, expect, it } from "vitest";
import { PrismaService } from "./prisma.service.js";

/**
 * Com o pool de 3, 4 transações em paralelo não abrem a 4ª conexão: a 4ª espera a vaga na fila do pool.
 * (A criação de pedido não chega a isso: ela deixa no máximo `maxConcurrentCreations` (1 com o pool de 3)
 * criações em paralelo, porque cada uma usa 2 conexões; ver `prisma-order-creation-pool.integration.test.ts`.) Aqui a fila é provada
 * pela concorrência observada, não pelo relógio.
 */
describe("fila do pool (banco real)", () => {
  const prisma = new PrismaService();

  afterAll(async () => {
    await prisma.onModuleDestroy();
  });

  it("4 transações em paralelo: no máximo 3 rodam juntas, a 4ª espera a vaga e todas terminam", async () => {
    let ativas = 0;
    let maximoAtivas = 0;

    const resultados = await Promise.all(
      Array.from({ length: 4 }, (_, i) =>
        prisma.$transaction(async (tx) => {
          ativas += 1;
          maximoAtivas = Math.max(maximoAtivas, ativas);
          await tx.$queryRaw`SELECT 1 AS ok FROM pg_sleep(0.4)`;
          ativas -= 1;
          return i;
        }),
      ),
    );

    expect(maximoAtivas).toBe(3);
    expect(resultados).toEqual([0, 1, 2, 3]);
  }, 20_000);
});
