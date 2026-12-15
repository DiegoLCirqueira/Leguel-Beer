import { resolve } from "node:path";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

describe("ESLint ignora o bundle gerado da Vercel", () => {
  it("api/_bundle.mjs (gitignored, gerado por build:vercel) nao e linted", async () => {
    const eslint = new ESLint({ cwd: resolve(__dirname, "..") });
    expect(await eslint.isPathIgnored(resolve(__dirname, "../api/_bundle.mjs"))).toBe(true);
  });
});
