import { describe, expect, it } from "vitest";
import type { AppLogger } from "../logging/app-logger.js";
import { SupabaseKeepAlive } from "./supabase-keep-alive.js";

const URL_BASE = "https://projeto.supabase.co";
const ANON_KEY = "chave-anon-de-teste";

function setup(fetchFn: typeof fetch, baseUrl = URL_BASE, anonKey = ANON_KEY, timeoutMs = 3000) {
  const logs: { level: string; message: string; context: unknown }[] = [];
  const logger = {
    info: (message: string, context: unknown) => logs.push({ level: "info", message, context }),
    warn: (message: string, context: unknown) => logs.push({ level: "warn", message, context }),
  } as unknown as AppLogger;
  return { keepAlive: new SupabaseKeepAlive(baseUrl, anonKey, logger, fetchFn, timeoutMs), logs };
}

describe("SupabaseKeepAlive", () => {
  it("chama GET /auth/v1/health e GET /rest/v1/ com a chave anon no cabeçalho apikey e um prazo cada", async () => {
    const calls: { url: string; init: RequestInit | undefined }[] = [];
    const { keepAlive } = setup(async (url, init) => {
      calls.push({ url: String(url), init });
      return new Response("{}", { status: 200 });
    });

    await keepAlive.ping();

    expect(calls.map((call) => call.url).sort()).toEqual([
      `${URL_BASE}/auth/v1/health`,
      `${URL_BASE}/rest/v1/`,
    ]);
    for (const call of calls) {
      expect(call.init?.method).toBe("GET");
      expect(call.init?.headers).toEqual({ apikey: ANON_KEY });
      expect(call.init?.signal).toBeInstanceOf(AbortSignal);
    }
  });

  it("aceita a URL com barra no fim sem duplicá-la", async () => {
    const called: string[] = [];
    const { keepAlive } = setup(async (url) => {
      called.push(String(url));
      return new Response("{}", { status: 200 });
    }, `${URL_BASE}/`);

    await keepAlive.ping();

    expect(called.sort()).toEqual([`${URL_BASE}/auth/v1/health`, `${URL_BASE}/rest/v1/`]);
  });

  it("registra só o alvo e o status HTTP de cada chamada, nunca a chave nem a URL", async () => {
    const { keepAlive, logs } = setup(async (url) =>
      String(url).includes("/rest/")
        ? new Response("{}", { status: 200 })
        : new Response("{}", { status: 401 }),
    );

    await keepAlive.ping();

    expect(logs.map((log) => log.context)).toEqual(
      expect.arrayContaining([
        { alvo: "auth", status: 401 },
        { alvo: "rest", status: 200 },
      ]),
    );
    expect(logs).toHaveLength(2);
    expect(JSON.stringify(logs)).not.toContain(ANON_KEY);
    expect(JSON.stringify(logs)).not.toContain("supabase.co");
  });

  it("não lança quando a rede falha e registra um aviso sem detalhe do erro", async () => {
    const { keepAlive, logs } = setup(async () => {
      throw new Error(`falhou em ${URL_BASE} com ${ANON_KEY}`);
    });

    await expect(keepAlive.ping()).resolves.toBeUndefined();

    expect(logs).toHaveLength(2);
    expect(logs.every((log) => log.level === "warn")).toBe(true);
    expect(JSON.stringify(logs)).not.toContain(ANON_KEY);
    expect(JSON.stringify(logs)).not.toContain("supabase.co");
  });

  it("uma chamada que falha não impede a outra", async () => {
    const { keepAlive, logs } = setup(async (url) => {
      if (String(url).includes("/auth/")) throw new Error("fora");
      return new Response("{}", { status: 200 });
    });

    await keepAlive.ping();

    expect(logs.map((log) => log.context)).toContainEqual({ alvo: "rest", status: 200 });
  });

  it("desiste no prazo quando o Supabase não responde, sem lançar", async () => {
    const { keepAlive, logs } = setup(
      (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(new Error("abortado")));
        }),
      URL_BASE,
      ANON_KEY,
      20,
    );

    await expect(keepAlive.ping()).resolves.toBeUndefined();

    expect(logs).toHaveLength(2);
    expect(logs.every((log) => log.level === "warn")).toBe(true);
  });

  it("sem URL ou sem chave não chama a rede nem registra nada", async () => {
    let calls = 0;
    const fetchFn = (async () => {
      calls += 1;
      return new Response("{}");
    }) as typeof fetch;

    for (const [url, key] of [
      ["", ANON_KEY],
      [URL_BASE, ""],
    ] as const) {
      const { keepAlive, logs } = setup(fetchFn, url, key);
      await keepAlive.ping();
      expect(logs).toEqual([]);
    }

    expect(calls).toBe(0);
  });
});
