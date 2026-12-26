import { afterEach, describe, expect, it, vi } from "vitest";
import type { PrismaService } from "../../../common/prisma/prisma.service.js";
import { DATABASE_HEALTH_DEADLINE_MS, PrismaDatabaseHealth } from "./prisma-database-health.js";

const comBanco = (consulta: () => Promise<unknown>, logger: FakeLogger = novoLogger()) =>
  new PrismaDatabaseHealth({ $queryRaw: consulta } as unknown as PrismaService, logger);

interface FakeLogger {
  avisos: { mensagem: string; contexto: Record<string, unknown> }[];
  warn(mensagem: string, contexto?: Record<string, unknown>): void;
}
function novoLogger(): FakeLogger {
  const avisos: FakeLogger["avisos"] = [];
  return { avisos, warn: (mensagem, contexto = {}) => void avisos.push({ mensagem, contexto }) };
}

describe("PrismaDatabaseHealth", () => {
  it("está no ar quando o SELECT 1 responde", async () => {
    expect(await comBanco(() => Promise.resolve([{ "?column?": 1 }])).isUp()).toBe(true);
  });

  it("está fora do ar, sem lançar, quando o banco recusa a consulta", async () => {
    expect(await comBanco(() => Promise.reject(new Error("connection refused"))).isUp()).toBe(
      false,
    );
  });

  describe("prazo da consulta (conexão morta depois da inatividade)", () => {
    afterEach(() => vi.useRealTimers());

    it("uma consulta que nunca volta vira 'fora do ar' no prazo, sem pendurar o /health", async () => {
      vi.useFakeTimers();
      const pendente = comBanco(() => new Promise(() => {})).isUp();
      let resposta: boolean | undefined;
      void pendente.then((r) => (resposta = r));

      await vi.advanceTimersByTimeAsync(DATABASE_HEALTH_DEADLINE_MS - 1);
      expect(resposta).toBeUndefined();
      await vi.advanceTimersByTimeAsync(1);

      expect(resposta).toBe(false);
    });

    it("o prazo cobre a conexão fria: 6 s, acima dos 5 s de conexão do pool, e a consulta rápida não deixa temporizador pendente", async () => {
      expect(DATABASE_HEALTH_DEADLINE_MS).toBe(6000);
      vi.useFakeTimers();

      expect(await comBanco(() => Promise.resolve([{ "?column?": 1 }])).isUp()).toBe(true);
      expect(vi.getTimerCount()).toBe(0);
    });
  });

  describe("log de duração (sem segredo) quando falha ou fica lenta", () => {
    afterEach(() => vi.useRealTimers());

    it("consulta rápida e boa não loga nada", async () => {
      const logger = novoLogger();
      await comBanco(() => Promise.resolve([]), logger).isUp();
      expect(logger.avisos).toEqual([]);
    });

    it("estouro do prazo loga um aviso com a duração e o desfecho 'prazo'", async () => {
      vi.useFakeTimers();
      const logger = novoLogger();
      const pendente = comBanco(() => new Promise(() => {}), logger).isUp();
      await vi.advanceTimersByTimeAsync(DATABASE_HEALTH_DEADLINE_MS);
      await pendente;

      expect(logger.avisos).toEqual([
        {
          mensagem: "Consulta do /health lenta ou com falha",
          contexto: {
            desfecho: "prazo",
            duracaoMs: DATABASE_HEALTH_DEADLINE_MS,
            instanciaFria: true,
          },
        },
      ]);
    });

    it("erro do banco loga o desfecho 'erro' só com o nome do erro, sem a mensagem", async () => {
      const logger = novoLogger();
      const erro = new Error("password authentication failed for user postgres");
      erro.name = "ConnectionError";
      await comBanco(() => Promise.reject(erro), logger).isUp();

      expect(logger.avisos).toHaveLength(1);
      expect(logger.avisos[0]?.contexto).toMatchObject({
        desfecho: "erro",
        erro: "ConnectionError",
        instanciaFria: true,
      });
      expect(JSON.stringify(logger.avisos)).not.toContain("password");
    });

    it("consulta que deu certo mas levou 2 s ou mais loga o desfecho 'lenta'", async () => {
      vi.useFakeTimers();
      const logger = novoLogger();
      const lenta = comBanco(
        () => new Promise((resolve) => setTimeout(resolve, 2500)),
        logger,
      ).isUp();
      await vi.advanceTimersByTimeAsync(2500);

      expect(await lenta).toBe(true);
      expect(logger.avisos[0]?.contexto).toMatchObject({ desfecho: "lenta", duracaoMs: 2500 });
    });

    it("só a primeira consulta da instância é 'fria'", async () => {
      const logger = novoLogger();
      const saude = comBanco(() => Promise.reject(new Error("x")), logger);
      await saude.isUp();
      await saude.isUp();

      expect(logger.avisos.map((a) => a.contexto["instanciaFria"])).toEqual([true, false]);
    });
  });
});
