import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/** Versão instalada, lida do `package.json` em `apps/api/node_modules` (o `exports` de alguns pacotes não o expõe). */
function versaoInstalada(pacote: string): number[] {
  const arquivo = fileURLToPath(
    new URL(`../../node_modules/${pacote}/package.json`, import.meta.url),
  );
  const { version } = JSON.parse(readFileSync(arquivo, "utf8")) as { version: string };
  return version.split(".").map(Number);
}

/** Piso das ferramentas de desenvolvimento (rotina mensal de 16/12/2026): mesma versão maior, não anterior. */
const PISOS = [
  ["vitest", [5, 1, 2]],
  ["@vitest/coverage-v8", [5, 1, 2]],
  ["eslint", [10, 17, 0]],
  ["dependency-cruiser", [18, 9, 1]],
] as const;

describe("dependências das ferramentas de desenvolvimento", () => {
  it.each(PISOS)("%s não é anterior ao piso", (pacote, piso) => {
    const [maior = 0, menor = 0, patch = 0] = versaoInstalada(pacote);

    expect(maior).toBe(piso[0]);
    expect([menor, patch]).toSatisfy(
      ([m, p]: number[]) => m! > piso[1] || (m === piso[1] && p! >= piso[2]),
    );
  });
});
