import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const config = JSON.parse(readFileSync(new URL("../../vercel.json", import.meta.url), "utf8")) as {
  rewrites?: { source: string; destination: string }[];
  crons?: { path: string; schedule: string }[];
  functions?: Record<string, { maxDuration?: number }>;
};

describe("vercel.json do leguele-api", () => {
  it("manda todas as rotas (inclusive /live, /health e o cron) para a função em /api", () => {
    expect(config.rewrites).toEqual([{ source: "/(.*)", destination: "/api" }]);
  });

  it("mantém o cron diário de expirar pedidos", () => {
    expect(config.crons).toEqual([{ path: "/cron/expirar-pedidos", schedule: "0 7 * * *" }]);
  });

  it("limita a função da API a 30 s (teto de segurança; o padrão do Hobby com Fluid é 300 s)", () => {
    // A chave é o arquivo-fonte da função, relativo à raiz do projeto (apps/api): se o arquivo mudar de nome, a chave deixa de casar.
    const arquivoDaFuncao = new URL("../../api/index.mjs", import.meta.url);
    expect(existsSync(arquivoDaFuncao)).toBe(true);
    expect(config.functions?.["api/index.mjs"]?.maxDuration).toBe(30);
    expect(Object.keys(config.functions ?? {})).toEqual(["api/index.mjs"]);
  });
});
