import { describe, expect, it, vi } from "vitest";

const adaptadores: unknown[] = [];
vi.mock("@prisma/adapter-pg", async (importOriginal) => {
  const original = await importOriginal<typeof import("@prisma/adapter-pg")>();
  return {
    ...original,
    PrismaPg: vi.fn(function (opcoes: ConstructorParameters<typeof original.PrismaPg>[0]) {
      adaptadores.push(opcoes);
      return new original.PrismaPg(opcoes);
    }),
  };
});

import { PrismaService } from "./prisma.service.js";
import { POOL_LIMITS, poolConfigFromEnv } from "./pool-config.js";

describe("poolConfigFromEnv: prazos e tamanho do pool para serverless", () => {
  const config = poolConfigFromEnv({ DATABASE_URL: "postgresql://u:p@host:6543/db" });

  it("usa a DATABASE_URL e nenhuma outra variável de acesso", () => {
    expect(config.connectionString).toBe("postgresql://u:p@host:6543/db");
  });

  it("não espera conexão para sempre: prazo de ~5 s para conectar", () => {
    expect(config.connectionTimeoutMillis).toBe(5000);
  });

  it("não espera consulta para sempre: prazo de ~8 s por consulta", () => {
    expect(config.query_timeout).toBe(8000);
  });

  it("mantém o socket vivo (keepAlive) para a conexão parada não morrer calada", () => {
    expect(config.keepAlive).toBe(true);
  });

  it("pool pequeno: no máximo 3 conexões por instância (várias instâncias serverless dividem o limite do pooler)", () => {
    expect(config.max).toBe(POOL_LIMITS.max);
    expect(config.max).toBe(3);
  });
});

describe("PrismaService", () => {
  it("monta o adaptador com a configuração do pool", () => {
    process.env["DATABASE_URL"] = "postgresql://u:p@host:6543/db";
    adaptadores.length = 0;

    new PrismaService();

    expect(adaptadores).toEqual([poolConfigFromEnv(process.env)]);
  });
});
