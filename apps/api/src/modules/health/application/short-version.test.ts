import { describe, expect, it } from "vitest";
import { shortVersion } from "./short-version.js";

describe("shortVersion", () => {
  it("devolve os 7 primeiros caracteres do SHA do commit da Vercel", () => {
    expect(
      shortVersion({ VERCEL_GIT_COMMIT_SHA: "3d6812a5c0ffee1234567890abcdef1234567890" }),
    ).toBe("3d6812a");
  });

  it("aceita SHA maiúsculo e o normaliza para minúsculo", () => {
    expect(shortVersion({ VERCEL_GIT_COMMIT_SHA: "ABCDEF1234567890" })).toBe("abcdef1");
  });

  it.each([
    ["ausente", {}],
    ["vazia", { VERCEL_GIT_COMMIT_SHA: "" }],
    ["curta demais", { VERCEL_GIT_COMMIT_SHA: "abc12" }],
    [
      "com texto que não é SHA (nunca vaza o valor)",
      { VERCEL_GIT_COMMIT_SHA: "segredo-do-ambiente" },
    ],
    ["com SHA e lixo junto", { VERCEL_GIT_COMMIT_SHA: "3d6812a; DATABASE_URL=x" }],
  ])("variável %s: devolve 'local'", (_caso, env) => {
    expect(shortVersion(env)).toBe("local");
  });

  it("só lê a variável do commit: nenhuma outra variável entra no resultado", () => {
    expect(
      shortVersion({ DATABASE_URL: "postgresql://x", VERCEL_ENV: "production", VERCEL_URL: "a.b" }),
    ).toBe("local");
  });
});
