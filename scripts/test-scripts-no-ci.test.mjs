import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const pacote = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

// O CI roda `pnpm arch`, que chama `test:scripts`: o que não estiver ali não roda no CI.
test("test:scripts roda os testes node:test de scripts/ (a porta do audit) e o do ignoreCommand", () => {
  const comando = pacote.scripts["test:scripts"];

  assert.match(comando, /node --test "scripts\/\*\.test\.mjs"/);
  assert.match(comando, /vercel-ignore-build\.test\.sh/);
  assert.match(pacote.scripts.arch, /pnpm test:scripts/);
});
