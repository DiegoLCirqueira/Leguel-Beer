import { afterEach, describe, expect, it, vi } from "vitest";
import { CodedHttpError } from "../../../common/errors/coded-http-error.js";
import type { PrismaService } from "../../../common/prisma/prisma.service.js";
import { PrismaOrderCreation } from "./prisma-order-creation.js";

/** Prisma de mentira: cada `$transaction` fica presa até o teste soltar (ou falha com o erro dado). */
function comPrisma() {
  const soltar: (() => void)[] = [];
  const chamadas: number[] = [];
  const prisma = {
    $transaction: vi.fn(() => {
      chamadas.push(chamadas.length + 1);
      return new Promise<string>((resolve) => soltar.push(() => resolve("criado")));
    }),
  } as unknown as PrismaService;
  return { prisma, soltar, chamadas };
}

const trabalho = async () => "x";

describe("PrismaOrderCreation: fila de criações com prazo", () => {
  afterEach(() => vi.useRealTimers());

  it("a criação que espera 8 s na fila é recusada com 503 ORDER_BUSY", async () => {
    vi.useFakeTimers();
    const { prisma } = comPrisma();
    const criacao = new PrismaOrderCreation(prisma, 1);
    void criacao.run("a", trabalho);
    const espera = criacao.run("b", trabalho);
    const resultado = espera.then(
      () => undefined,
      (erro: unknown) => erro,
    );

    await vi.advanceTimersByTimeAsync(7_999);
    let resolvida = false;
    void resultado.then(() => (resolvida = true));
    await vi.advanceTimersByTimeAsync(0);
    expect(resolvida).toBe(false);
    await vi.advanceTimersByTimeAsync(1);

    const erro = await resultado;
    expect(erro).toBeInstanceOf(CodedHttpError);
    expect(erro).toMatchObject({
      status: 503,
      code: "ORDER_BUSY",
      message: "Muitos pedidos agora, tente de novo",
    });
  });

  it("quem desistiu sai da fila e não leva a vaga: a próxima criação recebe a vaga quando a primeira termina", async () => {
    vi.useFakeTimers();
    const { prisma, soltar, chamadas } = comPrisma();
    const criacao = new PrismaOrderCreation(prisma, 1);
    const primeira = criacao.run("a", trabalho);
    const segunda = criacao.run("b", trabalho).catch((erro: unknown) => erro);
    await vi.advanceTimersByTimeAsync(5_000);
    const terceira = criacao.run("c", trabalho);

    await vi.advanceTimersByTimeAsync(3_000);
    expect(await segunda).toBeInstanceOf(CodedHttpError);
    soltar[0]?.();
    await primeira;
    await vi.advanceTimersByTimeAsync(0);
    soltar[1]?.();

    expect(await terceira).toBe("criado");
    // Só a primeira e a terceira abriram transação: a segunda desistiu antes.
    expect(chamadas).toEqual([1, 2]);
  });

  it("a criação que entra a tempo segue normal e não deixa temporizador pendente", async () => {
    vi.useFakeTimers();
    const { prisma, soltar } = comPrisma();
    const criacao = new PrismaOrderCreation(prisma, 1);
    const primeira = criacao.run("a", trabalho);
    const segunda = criacao.run("b", trabalho);
    await vi.advanceTimersByTimeAsync(2_000);

    soltar[0]?.();
    await primeira;
    await vi.advanceTimersByTimeAsync(0);
    soltar[1]?.();

    expect(await segunda).toBe("criado");
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("PrismaOrderCreation: P2028 da transação", () => {
  const comErro = (erro: unknown) => {
    const prisma = { $transaction: vi.fn().mockRejectedValue(erro) } as unknown as PrismaService;
    return { prisma, transacao: prisma.$transaction as unknown as ReturnType<typeof vi.fn> };
  };

  it("P2028 (espera por conexão ou timeout da transação) vira 503 ORDER_BUSY, sem repetir a transação", async () => {
    const { prisma, transacao } = comErro(
      Object.assign(new Error("Transaction API error"), { code: "P2028" }),
    );

    await expect(new PrismaOrderCreation(prisma).run("a", trabalho)).rejects.toMatchObject({
      status: 503,
      code: "ORDER_BUSY",
      message: "Muitos pedidos agora, tente de novo",
    });
    expect(transacao).toHaveBeenCalledTimes(1);
  });

  it("outro erro do Prisma segue como veio", async () => {
    const original = Object.assign(new Error("deadlock"), { code: "P2034" });
    const { prisma } = comErro(original);

    await expect(new PrismaOrderCreation(prisma).run("a", trabalho)).rejects.toBe(original);
  });
});
