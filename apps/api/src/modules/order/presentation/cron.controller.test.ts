import { UnauthorizedException } from "@nestjs/common";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ProjectKeepAlive } from "../../../common/keep-alive/project-keep-alive.js";
import type { AppLogger } from "../../../common/logging/app-logger.js";
import type { ExpireDueOrders } from "../application/expire-due-orders.js";
import { CronController, KEEP_ALIVE_DEADLINE_MS } from "./cron.controller.js";

function controller(
  secret: string,
  failures: { orderId: string; error: unknown }[] = [],
  expired = 0,
  keepAlive?: ProjectKeepAlive,
  processed = expired + failures.length,
  demoraMs = 0,
) {
  const calls: number[] = [];
  const pings: number[] = [];
  const errors: { message: string; context: unknown }[] = [];
  const infos: { message: string; context: unknown }[] = [];
  const warnings: string[] = [];
  const expirer = {
    execute: async () => {
      calls.push(1);
      if (demoraMs > 0) await new Promise((resolve) => setTimeout(resolve, demoraMs));
      return { expired, processed, failures };
    },
  } as unknown as ExpireDueOrders;
  const logger = {
    error: (message: string, context: unknown) => errors.push({ message, context }),
    info: (message: string, context: unknown) => infos.push({ message, context }),
    warn: (message: string) => warnings.push(message),
  } as unknown as AppLogger;
  const keep: ProjectKeepAlive = keepAlive ?? { ping: async () => void pings.push(1) };
  return {
    cron: new CronController(expirer, secret, logger, keep),
    calls,
    pings,
    errors,
    infos,
    warnings,
  };
}

describe("CronController", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  it("sem segredo configurado recusa até o cabeçalho 'Bearer ' vazio e não expira nada", async () => {
    const { cron, calls } = controller("");

    await expect(cron.expire("Bearer ")).rejects.toBeInstanceOf(UnauthorizedException);

    expect(calls).toEqual([]);
  });

  it("loga o id do pedido e o tipo do erro de cada falha, sem a mensagem nem dado do cliente", async () => {
    const failure = Object.assign(new Error("telefone 82999990000 da Ana Souza"), {
      code: "P2034",
    });
    const { cron, errors } = controller("segredo", [{ orderId: "order-2", error: failure }]);

    const result = await cron.expire("Bearer segredo");

    expect(result).toEqual({ expirados: 0, falhas: 1 });
    expect(errors).toEqual([
      {
        message: "Falha ao expirar pedido",
        context: { orderId: "order-2", erro: "Error", codigo: "P2034" },
      },
    ]);
  });

  it("nome e código do erro com texto livre ou dado pessoal viram [omitido] no log", async () => {
    const failure = Object.assign(new Error("x"), { code: "ana.souza@leguele.test" });
    failure.name = "Falha: telefone 82999990000";
    const { cron, errors } = controller("segredo", [{ orderId: "order-3", error: failure }]);

    await cron.expire("Bearer segredo");

    expect(errors).toEqual([
      {
        message: "Falha ao expirar pedido",
        context: { orderId: "order-3", erro: "[omitido]", codigo: "[omitido]" },
      },
    ]);
  });

  it("devolve e loga quantos pedidos expirou e quantos falharam, só os números", async () => {
    // Relógio parado: a duração do disparo é zero de verdade, não "zero se a máquina for rápida".
    vi.useFakeTimers();
    const { cron, infos } = controller(
      "segredo",
      [{ orderId: "order-9", error: new Error("x") }],
      3,
    );

    const result = await cron.expire("Bearer segredo");

    expect(result).toEqual({ expirados: 3, falhas: 1 });
    expect(infos).toEqual([
      {
        message: "Cron de expiração concluído",
        context: { expirados: 3, falhas: 1, processados: 4, duracaoMs: 0 },
      },
    ]);
  });

  it("o log traz quantos foram processados (inclusive os já cancelados no uso) e a duração do disparo", async () => {
    vi.useFakeTimers();
    const { cron, infos } = controller("segredo", [], 2, undefined, 5, 1200);

    const resposta = cron.expire("Bearer segredo");
    await vi.advanceTimersByTimeAsync(1200);
    const result = await resposta;

    expect(result).toEqual({ expirados: 2, falhas: 0 });
    expect(infos[0]?.context).toEqual({
      expirados: 2,
      falhas: 0,
      processados: 5,
      duracaoMs: 1200,
    });
  });

  it("sem pedido vencido ainda registra a varredura, com zero", async () => {
    vi.useFakeTimers();
    const { cron, infos } = controller("segredo");

    expect(await cron.expire("Bearer segredo")).toEqual({ expirados: 0, falhas: 0 });
    expect(infos[0]?.context).toEqual({
      expirados: 0,
      falhas: 0,
      processados: 0,
      duracaoMs: 0,
    });
  });

  it("mantém o projeto do Supabase ativo a cada disparo autorizado", async () => {
    const { cron, pings } = controller("segredo");

    await cron.expire("Bearer segredo");

    expect(pings).toEqual([1]);
  });

  it("não pede o keep-alive quando o segredo está errado", async () => {
    const { cron, pings } = controller("segredo");

    await expect(cron.expire("Bearer outro")).rejects.toBeInstanceOf(UnauthorizedException);

    expect(pings).toEqual([]);
  });

  it("um keep-alive que falha não derruba o cron nem muda a resposta", async () => {
    const { cron } = controller("segredo", [], 2, {
      ping: () => Promise.reject(new Error("fora")),
    });

    expect(await cron.expire("Bearer segredo")).toEqual({ expirados: 2, falhas: 0 });
  });

  describe("prazo total do keep-alive", () => {
    afterEach(() => vi.useRealTimers());

    it("um ping que nunca resolve não segura a resposta: o cron responde com o resultado da expiração no prazo", async () => {
      vi.useFakeTimers();
      const { cron } = controller("segredo", [], 2, { ping: () => new Promise<void>(() => {}) });
      let resposta: unknown;
      const pendente = cron.expire("Bearer segredo").then((r) => (resposta = r));

      await vi.advanceTimersByTimeAsync(KEEP_ALIVE_DEADLINE_MS - 1);
      expect(resposta).toBeUndefined();
      await vi.advanceTimersByTimeAsync(1);
      await pendente;

      expect(resposta).toEqual({ expirados: 2, falhas: 0 });
    });

    it("o prazo é curto (até 5 s) e a expiração não espera nem depende dele", async () => {
      expect(KEEP_ALIVE_DEADLINE_MS).toBeLessThanOrEqual(5000);
      vi.useFakeTimers();
      const { cron, calls } = controller("segredo", [], 1, {
        ping: () => new Promise<void>(() => {}),
      });

      void cron.expire("Bearer segredo");

      expect(calls).toEqual([1]);
    });

    it("com o ping rápido responde na hora e não deixa temporizador pendente", async () => {
      vi.useFakeTimers();
      const { cron } = controller("segredo", [], 3);

      expect(await cron.expire("Bearer segredo")).toEqual({ expirados: 3, falhas: 0 });
      expect(vi.getTimerCount()).toBe(0);
    });
  });

  it("avisa no boot que o cron fica mudo quando o segredo falta em produção", () => {
    vi.stubEnv("NODE_ENV", "production");

    const { warnings } = controller("");

    expect(warnings).toEqual([
      "CRON_SECRET ausente: o cron de expiração recusa todas as chamadas e os pedidos vencidos só expiram na checagem no uso.",
    ]);
  });

  it("avisa quando o segredo tem menos de 32 caracteres e fica quieto com 32 ou mais", () => {
    vi.stubEnv("NODE_ENV", "production");

    expect(controller("curto").warnings).toEqual([
      "CRON_SECRET com menos de 32 caracteres: use um segredo aleatório maior.",
    ]);
    expect(controller("x".repeat(32)).warnings).toEqual([]);
  });

  it("fora de produção a falta do segredo não gera aviso", () => {
    vi.stubEnv("NODE_ENV", "development");

    expect(controller("").warnings).toEqual([]);
  });

  it("segue a regra de produção do limite: qualquer VERCEL_ENV (preview inclusive) avisa a falta do segredo", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("VERCEL_ENV", "preview");

    const { warnings } = controller("");

    expect(warnings).toEqual([
      "CRON_SECRET ausente: o cron de expiração recusa todas as chamadas e os pedidos vencidos só expiram na checagem no uso.",
    ]);
  });
});
