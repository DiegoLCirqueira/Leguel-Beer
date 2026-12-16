import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import nextConfig from "../../../next.config";

function arquivos(dir: string): string[] {
  return readdirSync(dir).flatMap((nome) => {
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) return arquivos(caminho);
    return caminho.endsWith(".tsx") && !caminho.endsWith(".test.tsx") ? [caminho] : [];
  });
}

describe("imagens", () => {
  it("todo <Image> tem sizes, para o Next não pedir a variante larga de 384 px", () => {
    const sem: string[] = [];
    for (const arquivo of arquivos(join(__dirname, "..", ".."))) {
      for (const tag of readFileSync(arquivo, "utf8").match(/<Image\b[\s\S]*?\/>/g) ?? []) {
        if (!tag.includes("sizes=")) sem.push(`${arquivo.split("/src/")[1]}: ${tag.slice(0, 60)}`);
      }
    }
    expect(sem).toEqual([]);
  });

  it("as imagens otimizadas ficam em cache por 31 dias", () => {
    expect(nextConfig.images?.minimumCacheTTL).toBe(31 * 24 * 60 * 60);
  });
});
