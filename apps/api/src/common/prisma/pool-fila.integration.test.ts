import { afterAll, describe, expect, it } from "vitest";
import { PrismaService } from "./prisma.service.js";

/**
 * A criação de pedido deixa 4 transações em paralelo (MAX_CONCURRENT_CREATIONS), cada uma com uma
 * conexão. Com o pool de 3, a 4ª espera na fila do pool em vez de abrir a 4ª conexão: aqui as 4
 * seguram a conexão por 0,4 s e todas terminam sem estourar nenhum prazo.
 */
describe("fila do pool (banco real)", () => {
  const prisma = new PrismaService();

  afterAll(async () => {
    await prisma.onModuleDestroy();
  });

  it("4 transações de 0,4 s em paralelo: a 4ª espera a vaga do pool de 3 e todas terminam", async () => {
    const inicio = Date.now();

    const resultados = await Promise.all(
      Array.from({ length: 4 }, () =>
        prisma.$transaction(async (tx) => {
          await tx.$queryRaw`SELECT 1 AS ok FROM pg_sleep(0.4)`;
          return Date.now() - inicio;
        }),
      ),
    );

    const total = Date.now() - inicio;
    // Duas levas de 0,4 s (3 + 1): com um pool maior as 4 terminariam juntas, em ~0,4 s.
    expect(total).toBeGreaterThanOrEqual(750);
    // Longe dos prazos: 2 s para abrir a transação (padrão do Prisma) e 5 s de conexão do pool.
    expect(total).toBeLessThan(2_000);
    expect(resultados).toHaveLength(4);
  });
});
