import { describe, expect, it, vi } from "vitest";
import type { PrismaService } from "../prisma/prisma.service.js";
import { assertSeedProducaoEnv, seedProducao } from "./seed-producao.js";

const POOLER =
  "postgresql://postgres.abc:segredo@aws-0-sa-east-1.pooler.supabase.com:6543/postgres";

function fakePrisma() {
  const calls: string[] = [];
  const model = (name: string) => ({
    upsert: vi.fn(async () => {
      calls.push(`${name}.upsert`);
      return { id: "id" };
    }),
    findUnique: vi.fn(async () => null),
    create: vi.fn(async () => {
      calls.push(`${name}.create`);
      return { id: "id" };
    }),
    deleteMany: vi.fn(async () => {
      calls.push(`${name}.deleteMany`);
    }),
  });
  const client = {
    category: model("category"),
    beer: model("beer"),
    deliverySettings: model("deliverySettings"),
    stockMovement: model("stockMovement"),
    $transaction: async (fn: (tx: unknown) => Promise<void>) => fn(client),
  };
  return { prisma: client as unknown as PrismaService, calls };
}

describe("assertSeedProducaoEnv", () => {
  it("recusa sem CONFIRMO_SEED_PRODUCAO=sim", () => {
    expect(() => assertSeedProducaoEnv({ DATABASE_URL: POOLER })).toThrow(/CONFIRMO_SEED_PRODUCAO/);
    expect(() =>
      assertSeedProducaoEnv({ DATABASE_URL: POOLER, CONFIRMO_SEED_PRODUCAO: "true" }),
    ).toThrow(/CONFIRMO_SEED_PRODUCAO/);
  });

  it("recusa sem DATABASE_URL", () => {
    expect(() => assertSeedProducaoEnv({ CONFIRMO_SEED_PRODUCAO: "sim" })).toThrow(/DATABASE_URL/);
  });

  it.each(["localhost", "127.0.0.1", "[::1]"])("recusa host local (%s)", (host) => {
    expect(() =>
      assertSeedProducaoEnv({
        CONFIRMO_SEED_PRODUCAO: "sim",
        DATABASE_URL: `postgresql://postgres:postgres@${host}:54322/postgres`,
      }),
    ).toThrow(/pooler/);
  });

  it("recusa host que não é o pooler do Supabase e não vaza a URL na mensagem", () => {
    const url = "postgresql://u:senha-secreta@db.exemplo.com:5432/postgres";
    let message = "";
    try {
      assertSeedProducaoEnv({ CONFIRMO_SEED_PRODUCAO: "sim", DATABASE_URL: url });
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toMatch(/pooler/);
    expect(message).not.toContain("senha-secreta");
    expect(message).not.toContain("exemplo.com");
  });

  it("recusa URL inválida sem vazá-la", () => {
    expect(() =>
      assertSeedProducaoEnv({ CONFIRMO_SEED_PRODUCAO: "sim", DATABASE_URL: "lixo-senha" }),
    ).toThrow(/pooler/);
  });

  it("aceita host do pooler do Supabase com a confirmação", () => {
    expect(() =>
      assertSeedProducaoEnv({ CONFIRMO_SEED_PRODUCAO: "sim", DATABASE_URL: POOLER }),
    ).not.toThrow();
  });
});

describe("seedProducao", () => {
  it("não toca o banco quando a exigência falha", async () => {
    const { prisma, calls } = fakePrisma();
    await expect(seedProducao(prisma, { DATABASE_URL: POOLER })).rejects.toThrow();
    expect(calls).toEqual([]);
  });

  it("só cria o que falta (4 categorias, 16 cervejas, entrega) e nunca apaga", async () => {
    const { prisma, calls } = fakePrisma();
    const counts = await seedProducao(prisma, {
      DATABASE_URL: POOLER,
      CONFIRMO_SEED_PRODUCAO: "sim",
    });
    expect(counts).toEqual({ categories: 4, beers: 16, deliverySettings: 1 });
    expect(calls.filter((c) => c === "category.upsert")).toHaveLength(4);
    expect(calls.filter((c) => c === "beer.create")).toHaveLength(16);
    expect(calls).toContain("deliverySettings.upsert");
    expect(calls.some((c) => c.endsWith(".deleteMany"))).toBe(false);
  });
});
