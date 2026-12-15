import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const RAIZ = fileURLToPath(new URL("../../modules", import.meta.url));

function arquivos(pasta: string): string[] {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome);
    return statSync(caminho).isDirectory() ? arquivos(caminho) : [caminho];
  });
}

/**
 * Mensagens que o cliente pode ler: o texto do `super("...")` dos erros de domínio e o terceiro
 * argumento literal de `new CodedHttpError(status, "CODIGO", "mensagem")`.
 */
function mensagensDeErro(): { arquivo: string; texto: string }[] {
  const achadas: { arquivo: string; texto: string }[] = [];
  for (const arquivo of arquivos(RAIZ)) {
    if (!arquivo.endsWith(".ts") || arquivo.endsWith(".test.ts")) continue;
    const fonte = readFileSync(arquivo, "utf8");
    const dominio = /\/domain\/[^/]+\.ts$/.test(arquivo);
    const literais = [
      ...(dominio ? fonte.matchAll(/super\(\s*"([^"]+)"/g) : []),
      ...fonte.matchAll(/new CodedHttpError\(\s*\d+,\s*"[A-Z_]+",\s*"([^"]+)"/g),
    ];
    for (const [, texto] of literais) {
      if (texto) achadas.push({ arquivo: arquivo.replace(RAIZ, "modules"), texto });
    }
  }
  return achadas;
}

const EM_INGLES =
  /\b(the|not|found|invalid|error|failed|unable|cannot|missing|already|exceeded|forbidden|unauthorized|required)\b/i;
const DETALHE_INTERNO =
  /\b(prisma|sql|select|postgres|supabase|jwt|uuid|stack|undefined|null|constraint|exception)\b|\/src\//i;

/**
 * Erros internos que nunca chegam ao cliente: a camada HTTP troca a mensagem por um texto fixo
 * ("Não conseguimos calcular o frete agora...", 503), então a frase técnica fica de fora da varredura.
 */
const INTERNAS = new Set([
  "modules/delivery/domain/delivery-settings-repository.ts",
  "modules/delivery/domain/maps.ts",
]);

describe("mensagens de erro entregues ao cliente", () => {
  const mensagens = mensagensDeErro().filter(({ arquivo }) => !INTERNAS.has(arquivo));

  it("a varredura encontra as mensagens (não passa em branco se o código mudar de lugar)", () => {
    expect(mensagens.length).toBeGreaterThanOrEqual(25);
  });

  it.each(mensagens.map((m) => [m.arquivo, m.texto] as const))(
    "%s: «%s» é uma frase em português, sem detalhe interno",
    (_arquivo, texto) => {
      expect(texto).toMatch(/^[A-ZÀ-Ú]/);
      expect(texto).toMatch(/[.!?]$/);
      expect(texto).not.toMatch(EM_INGLES);
      expect(texto).not.toMatch(DETALHE_INTERNO);
    },
  );
});
