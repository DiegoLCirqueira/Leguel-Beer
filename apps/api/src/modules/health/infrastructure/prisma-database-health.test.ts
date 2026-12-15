import { describe, expect, it } from "vitest";
import type { PrismaService } from "../../../common/prisma/prisma.service.js";
import { PrismaDatabaseHealth } from "./prisma-database-health.js";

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
});
