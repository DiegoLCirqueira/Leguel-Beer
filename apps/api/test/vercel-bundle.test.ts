import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";

// O bundle da função (api/index.mjs) é carregado por Node puro, como na Vercel: sem tsx, sem SWC do
// Vitest e sem require() de módulo ESM em runtime (o erro que derrubou a função no primeiro preview).
describe("bundle da função da Vercel", () => {
  it("sobe em Node puro, em produção, e responde /live 200 e o cron sem segredo 401", () => {
    execFileSync("node", ["scripts/build-vercel.mjs"], { stdio: "pipe" });
    const script = `
      import http from "node:http";
      const { default: handler } = await import("./api/index.mjs");
      const server = http.createServer(handler).listen(0);
      const base = "http://127.0.0.1:" + server.address().port;
      const live = (await fetch(base + "/live")).status;
      const cron = (await fetch(base + "/cron/expirar-pedidos")).status;
      console.log(JSON.stringify({ live, cron }));
      process.exit(0);`;
    const out = execFileSync("node", ["--input-type=module", "-e", script], {
      env: {
        PATH: process.env.PATH,
        NODE_ENV: "production",
        WEB_ORIGIN: "https://leguele-web.vercel.app",
        CRON_SECRET: "segredo-de-teste-com-mais-de-trinta-e-dois-caracteres",
        DATABASE_URL: "postgresql://u:p@127.0.0.1:1/inexistente",
        SUPABASE_URL: "http://127.0.0.1:54321",
        SUPABASE_ANON_KEY: "anon",
        ADMIN_EMAIL: "admin@example.com",
        MAPS_ADAPTER: "local",
      },
      encoding: "utf8",
    });
    const last = out.trim().split("\n").at(-1) ?? "";
    expect(JSON.parse(last)).toEqual({ live: 200, cron: 401 });
  }, 60_000);
});
