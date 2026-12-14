import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const config = JSON.parse(readFileSync(new URL("../../vercel.json", import.meta.url), "utf8")) as {
  rewrites?: { source: string; destination: string }[];
  crons?: { path: string; schedule: string }[];
};

describe("vercel.json do leguele-api", () => {
  it("manda todas as rotas (inclusive /live, /health e o cron) para a função em /api", () => {
    expect(config.rewrites).toEqual([{ source: "/(.*)", destination: "/api" }]);
  });

  it("mantém o cron diário de expirar pedidos", () => {
    expect(config.crons).toEqual([{ path: "/cron/expirar-pedidos", schedule: "0 7 * * *" }]);
  });
});
