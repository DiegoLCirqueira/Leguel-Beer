import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);

/** Versão instalada de um pacote, lida do `package.json` dele (o `exports` do Nest não o expõe). */
function versaoInstalada(pacote: string): string {
  const entrada = require.resolve(pacote);
  const raiz = entrada.slice(
    0,
    entrada.lastIndexOf(`node_modules/${pacote}/`) + `node_modules/${pacote}/`.length,
  );
  return (JSON.parse(readFileSync(`${raiz}package.json`, "utf8")) as { version: string }).version;
}

const NUCLEO = ["@nestjs/common", "@nestjs/core", "@nestjs/platform-express"];
/** Piso de patch (16/12/2026): 12.3.2 ficou para trás das correções 12.4 a 12.6. */
const PISO = [12, 6, 3];

describe("dependências do Nest", () => {
  it("o núcleo (common, core, platform-express) e o testing estão na mesma versão", () => {
    const versoes = [...NUCLEO, "@nestjs/testing"].map(versaoInstalada);

    expect(new Set(versoes).size).toBe(1);
  });

  it("a versão instalada não é anterior ao piso de patch", () => {
    const [maior, menor, patch] = versaoInstalada("@nestjs/core").split(".").map(Number) as [
      number,
      number,
      number,
    ];

    expect(maior).toBe(PISO[0]);
    expect([menor, patch]).toSatisfy(
      ([m, p]: number[]) => m! > PISO[1]! || (m === PISO[1] && p! >= PISO[2]!),
    );
  });

  it.each([
    ["@nestjs/swagger", [12, 1, 3]],
    ["@nestjs/throttler", [6, 8, 0]],
  ] as const)("%s não é anterior ao piso de versão (rotina mensal de 16/12)", (pacote, piso) => {
    const instalada = versaoInstalada(pacote).split(".").map(Number);
    const [maior, menor, patch] = piso;

    expect(instalada[0]).toBe(maior);
    expect([instalada[1], instalada[2]]).toSatisfy(
      ([m, p]: number[]) => m! > menor || (m === menor && p! >= patch),
    );
  });
});
