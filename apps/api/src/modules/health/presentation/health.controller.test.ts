import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppModule } from "../../../app.module.js";
import { PROJECT_KEEP_ALIVE } from "../../../common/keep-alive/project-keep-alive.js";
import { DATABASE_HEALTH } from "../application/database-health.js";

describe("GET /health", () => {
  let app: INestApplication;

  const pings: number[] = [];

  async function startWithDatabase(isUp: () => Promise<boolean>): Promise<INestApplication> {
    pings.length = 0;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(DATABASE_HEALTH)
      .useValue({ isUp })
      // Hermético: nenhum teste faz chamada real ao Supabase.
      .overrideProvider(PROJECT_KEEP_ALIVE)
      .useValue({ ping: async () => void pings.push(1) })
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
    return app;
  }

  afterEach(async () => {
    await app.close();
    vi.unstubAllEnvs();
  });

  it("responde 200 com o banco no ar", async () => {
    await startWithDatabase(() => Promise.resolve(true));

    const response = await request(app.getHttpServer()).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok", database: "up", version: "local" });
  });

  it("não dispara o keep-alive do Supabase: o /health é público e não pode gerar chamadas externas", async () => {
    await startWithDatabase(() => Promise.resolve(true));

    await request(app.getHttpServer()).get("/health");

    expect(pings).toEqual([]);
  });

  it("responde 503 com o banco fora do ar", async () => {
    await startWithDatabase(() => Promise.resolve(false));

    const response = await request(app.getHttpServer()).get("/health");

    expect(response.status).toBe(503);
    expect(response.body).toEqual({ status: "error", database: "down", version: "local" });
  });

  it("devolve a versão no ar: o SHA curto do commit que a Vercel informa", async () => {
    vi.stubEnv("VERCEL_GIT_COMMIT_SHA", "3d6812a5c0ffee1234567890abcdef1234567890");
    await startWithDatabase(() => Promise.resolve(true));

    const response = await request(app.getHttpServer()).get("/health");

    expect(response.body.version).toBe("3d6812a");
  });

  it("com o banco fora do ar a versão continua na resposta 503, e nenhuma outra variável aparece", async () => {
    vi.stubEnv("VERCEL_GIT_COMMIT_SHA", "3d6812a5c0ffee1234567890abcdef1234567890");
    vi.stubEnv("DATABASE_URL", "postgresql://usuario:senha-secreta@host/banco");
    await startWithDatabase(() => Promise.resolve(false));

    const response = await request(app.getHttpServer()).get("/health");

    expect(response.status).toBe(503);
    expect(response.body).toEqual({ status: "error", database: "down", version: "3d6812a" });
    expect(JSON.stringify(response.body)).not.toContain("senha-secreta");
  });
});
