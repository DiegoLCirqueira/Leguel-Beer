import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Prova que a entrada real da Vercel (api/index.ts) sobe com o ambiente de produção e responde sem banco.
describe("entrada serverless da Vercel (api/index.ts)", () => {
  const saved = { ...process.env };

  beforeAll(() => {
    Object.assign(process.env, {
      NODE_ENV: "production",
      WEB_ORIGIN: "https://leguele-web.vercel.app",
      CRON_SECRET: "segredo-de-teste",
      DATABASE_URL: "postgresql://u:p@127.0.0.1:1/inexistente",
      SUPABASE_URL: "http://127.0.0.1:54321",
      SUPABASE_ANON_KEY: "anon",
      ADMIN_EMAIL: "admin@example.com",
      MAPS_ADAPTER: "local",
    });
  });

  afterAll(() => {
    process.env = saved;
  });

  it("responde GET /live com 200, sem banco, e o cron sem segredo com 401", async () => {
    const { default: handler } = await import("../src/serverless/vercel-entry.js");

    const live = await request(handler).get("/live");
    const cron = await request(handler).get("/cron/expirar-pedidos");

    expect(live.status).toBe(200);
    expect(cron.status).toBe(401);
  });
});
