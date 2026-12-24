import { describe, expect, it } from "vitest";
import type { AppLogger } from "../logging/app-logger.js";
import { SupabaseAuthKeepAlive } from "./supabase-auth-keep-alive.js";

const URL_BASE = "https://projeto.supabase.co";
const ANON_KEY = "chave-anon-de-teste";

function setup(fetchFn: typeof fetch, baseUrl = URL_BASE, anonKey = ANON_KEY, timeoutMs = 3000) {
  const logs: { level: string; message: string; context: unknown }[] = [];
  const logger = {
    info: (message: string, context: unknown) => logs.push({ level: "info", message, context }),
    warn: (message: string, context: unknown) => logs.push({ level: "warn", message, context }),
  } as unknown as AppLogger;
  return {
    keepAlive: new SupabaseAuthKeepAlive(baseUrl, anonKey, logger, fetchFn, timeoutMs),
    logs,
  };
}

describe("SupabaseAuthKeepAlive", () => {
  it("chama GET /auth/v1/health do projeto com a chave anon no cabeçalho apikey e um prazo", async () => {
    const calls: { url: string; init: RequestInit | undefined }[] = [];
    const { keepAlive } = setup(async (url, init) => {
      calls.push({ url: String(url), init });
      return new Response("{}", { status: 200 });
    });

    await keepAlive.ping();

    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toBe(`${URL_BASE}/auth/v1/health`);
    expect(calls[0]?.init?.method).toBe("GET");
    expect(calls[0]?.init?.headers).toEqual({ apikey: ANON_KEY });
    expect(calls[0]?.init?.signal).toBeInstanceOf(AbortSignal);
  });

  it("aceita a URL com barra no fim sem duplicá-la", async () => {
    let called = "";
    const { keepAlive } = setup(async (url) => {
      called = String(url);
      return new Response("{}", { status: 200 });
    }, `${URL_BASE}/`);

    await keepAlive.ping();

    expect(called).toBe(`${URL_BASE}/auth/v1/health`);
  });

  it("registra só o status HTTP, nunca a chave nem a URL", async () => {
    const { keepAlive, logs } = setup(async () => new Response("{}", { status: 401 }));

    await keepAlive.ping();

    expect(logs).toHaveLength(1);
    expect(logs[0]?.context).toEqual({ status: 401 });
    expect(JSON.stringify(logs)).not.toContain(ANON_KEY);
    expect(JSON.stringify(logs)).not.toContain("supabase.co");
  });

  it("não lança quando a rede falha e registra um aviso sem detalhe do erro", async () => {
    const { keepAlive, logs } = setup(async () => {
      throw new Error(`falhou em ${URL_BASE} com ${ANON_KEY}`);
    });

    await expect(keepAlive.ping()).resolves.toBeUndefined();

    expect(logs).toHaveLength(1);
    expect(logs[0]?.level).toBe("warn");
    expect(JSON.stringify(logs)).not.toContain(ANON_KEY);
    expect(JSON.stringify(logs)).not.toContain("supabase.co");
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

    expect(logs[0]?.level).toBe("warn");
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
