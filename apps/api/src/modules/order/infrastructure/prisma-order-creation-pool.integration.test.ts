import { afterAll, describe, expect, it } from "vitest";
import { PrismaService } from "../../../common/prisma/prisma.service.js";
import { PrismaOrderCreation } from "./prisma-order-creation.js";

const esperar = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Cada criação de pedido segura uma conexão na transação e, lá dentro, a Geladeira e a cotação leem pelo
 * pool em OUTRA conexão. Com o pool pequeno (3), criações demais ao mesmo tempo seguram todas as
 * conexões e esperam, cada uma, uma segunda que nunca vem (a falha só aparece depois do prazo do pool).
 */
describe("criação de pedido com o pool pequeno (banco real)", () => {
  const prisma = new PrismaService();
  const criacao = new PrismaOrderCreation(prisma);

  afterAll(async () => {
    await prisma.onModuleDestroy();
  });

  it("4 criações simultâneas, cada uma com uma leitura fora da transação, terminam sem travar o pool", async () => {
    const inicio = Date.now();

    await Promise.all(
      Array.from({ length: 4 }, (_, i) =>
        criacao.run(`cliente-${i}`, async () => {
          // A transação segue aberta enquanto a leitura da Geladeira/cotação pede outra conexão.
          await esperar(150);
          await prisma.$queryRaw`SELECT 1 AS ok`;
        }),
      ),
    );

    // Sem travar: bem abaixo dos 5 s de espera por conexão do pool.
    expect(Date.now() - inicio).toBeLessThan(3_000);
  }, 20_000);

  it("a transação que espera vaga no pool por 3 s ainda abre (o prazo é de 5 s, não os 2 s do Prisma)", async () => {
    // Três transações de fora seguram o pool inteiro por ~3 s.
    const ocupando = Array.from({ length: 3 }, () =>
      prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT 1 AS ok FROM pg_sleep(3)`;
      }),
    );
    await esperar(300);
    const inicio = Date.now();

    const resultado = await criacao.run("cliente-fila", async () => "criado");

    expect(resultado).toBe("criado");
    expect(Date.now() - inicio).toBeGreaterThanOrEqual(2_000);
    await Promise.all(ocupando);
  }, 20_000);
});
