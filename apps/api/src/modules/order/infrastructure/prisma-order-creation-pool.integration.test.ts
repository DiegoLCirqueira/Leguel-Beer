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
    // Sem travar: se o pool prendesse, alguma criação rejeitaria (P2028) em vez de terminar.
    const resultados = await Promise.all(
      Array.from({ length: 4 }, (_, i) =>
        criacao.run(`cliente-${i}`, async () => {
          // A transação segue aberta enquanto a leitura da Geladeira/cotação pede outra conexão.
          await esperar(150);
          await prisma.$queryRaw`SELECT 1 AS ok`;
          return i;
        }),
      ),
    );

    expect(resultados).toEqual([0, 1, 2, 3]);
  }, 20_000);

  it("a transação que espera vaga no pool por mais de 2 s ainda abre (o prazo é de 5 s, não os 2 s do Prisma)", async () => {
    // Três transações de fora seguram o pool inteiro até o portão abrir.
    let abrirPortao: () => void = () => undefined;
    const portao = new Promise<void>((resolve) => {
      abrirPortao = resolve;
    });
    let seguras = 0;
    const ocupando = Array.from({ length: 3 }, () =>
      prisma.$transaction(
        async (tx) => {
          await tx.$queryRaw`SELECT 1 AS ok`;
          seguras += 1;
          await portao;
        },
        { timeout: 15_000 },
      ),
    );
    // Só começa quando as três já seguram uma conexão cada (sinal, não relógio).
    while (seguras < 3) await esperar(20);
    // O portão abre depois de 2,5 s: acima dos 2 s do Prisma, abaixo dos 5 s do prazo.
    const liberacao = setTimeout(abrirPortao, 2_500);

    const resultado = await criacao.run("cliente-fila", async () => "criado");

    clearTimeout(liberacao);
    expect(resultado).toBe("criado");
    await Promise.all(ocupando);
  }, 20_000);
});
