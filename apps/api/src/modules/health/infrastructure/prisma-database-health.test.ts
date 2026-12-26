import { afterEach, describe, expect, it, vi } from "vitest";
import type { PrismaService } from "../../../common/prisma/prisma.service.js";
import { DATABASE_HEALTH_DEADLINE_MS, PrismaDatabaseHealth } from "./prisma-database-health.js";

const comBanco = (consulta: () => Promise<unknown>) =>
  new PrismaDatabaseHealth({ $queryRaw: consulta } as unknown as PrismaService);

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

    it("o prazo é curto (até 5 s) e a consulta rápida não deixa temporizador pendente", async () => {
      expect(DATABASE_HEALTH_DEADLINE_MS).toBeLessThanOrEqual(5000);
      vi.useFakeTimers();

      expect(await comBanco(() => Promise.resolve([{ "?column?": 1 }])).isUp()).toBe(true);
      expect(vi.getTimerCount()).toBe(0);
    });
  });
});
