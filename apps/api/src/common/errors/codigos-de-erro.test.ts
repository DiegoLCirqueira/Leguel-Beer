import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  CODIGOS_DE_ERRO_DA_CONFIRMACAO,
  CODIGOS_DE_ERRO_DE_ENDERECO,
  CODIGOS_DE_ERRO_DO_PEDIDO,
} from "@leguele/shared";
import { describe, expect, it } from "vitest";

const RAIZ = new URL("../../", import.meta.url).pathname;
const README = readFileSync(join(RAIZ, "../README.md"), "utf8");

function fontes(pasta: string): string[] {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) return fontes(caminho);
    return caminho.endsWith(".ts") && !caminho.endsWith(".test.ts") ? [caminho] : [];
  });
}
const CODIGO_DA_API = fontes(RAIZ)
  .map((f) => readFileSync(f, "utf8"))
  .join("\n");

/** Os códigos que o shared entrega ao web são os que a API devolve e o README lista. */
describe("códigos de erro: shared, API e README dizem o mesmo", () => {
  const doShared = [
    ...CODIGOS_DE_ERRO_DO_PEDIDO,
    ...CODIGOS_DE_ERRO_DA_CONFIRMACAO,
    ...CODIGOS_DE_ERRO_DE_ENDERECO,
  ];

  it("o shared exporta os códigos de pedido, de confirmação e de endereço", () => {
    expect(CODIGOS_DE_ERRO_DE_ENDERECO).toEqual(["ADDRESS_LIMIT_REACHED", "ADDRESS_NOT_LOCATED"]);
  });

  it.each(doShared)("%s: a API o devolve e o README o lista", (codigo) => {
    expect(CODIGO_DA_API).toContain(`"${codigo}"`);
    expect(README).toContain(`\`${codigo}\``);
  });

  it("todo código gerado pela API (CodedHttpError) está no README", () => {
    const codigos = [...CODIGO_DA_API.matchAll(/CodedHttpError\(\s*\d+,\s*"([A-Z_]+)"/g)].map(
      (m) => m[1] as string,
    );
    expect(codigos.length).toBeGreaterThan(20);
    expect(codigos.filter((c) => !README.includes(`\`${c}\``))).toEqual([]);
  });
});
