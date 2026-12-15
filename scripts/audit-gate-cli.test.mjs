import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

// Roda o script de verdade com um `pnpm` falso no PATH, que devolve a saída e o código combinados.
const pasta = mkdtempSync(join(tmpdir(), "audit-gate-"));
const pnpmFalso = join(pasta, "pnpm");
writeFileSync(pnpmFalso, '#!/bin/sh\nprintf "%s" "$SAIDA_FALSA"\nexit "${CODIGO_FALSO:-0}"\n');
chmodSync(pnpmFalso, 0o755);

const rodar = (saida, codigo = 0) =>
  spawnSync("node", ["scripts/audit-gate.mjs"], {
    encoding: "utf8",
    env: {
      ...process.env,
      PATH: `${pasta}:${process.env.PATH}`,
      SAIDA_FALSA: saida,
      CODIGO_FALSO: String(codigo),
      AUDIT_HOJE: "2026-12-16",
    },
  });

const metadata = { vulnerabilities: { high: 0 } };
const grave = {
  github_advisory_id: "GHSA-aaaa-bbbb-cccc",
  severity: "high",
  module_name: "pacote-x",
  title: "Falha",
};

test("auditoria limpa passa (exit 0)", () => {
  const r = rodar(JSON.stringify({ advisories: {}, metadata }));

  assert.equal(r.status, 0, r.stderr);
});

test("aviso alto reprova (exit 1), mesmo com o pnpm saindo com código diferente de zero", () => {
  const r = rodar(JSON.stringify({ advisories: { 1: grave }, metadata }), 1);

  assert.equal(r.status, 1);
  assert.match(r.stderr, /GHSA-aaaa-bbbb-cccc \(high\) em pacote-x/);
});

test("falha aberta fechada: JSON de erro do registro não passa em silêncio (exit 2)", () => {
  for (const erro of [
    { error: { code: "ERR_PNPM_AUDIT_BAD_RESPONSE", message: "429 Too Many Requests" } },
    { error: "registro fora do ar" },
    // Erro junto de um corpo que parece completo: o erro vale mais que a ausência de avisos.
    { error: { code: "ERR_PNPM_AUDIT_BAD_RESPONSE" }, advisories: {}, metadata },
    { code: "ERR_PNPM_FETCH_503" },
    {},
    { advisories: {} },
    { advisories: [], metadata },
    { advisories: null, metadata },
  ]) {
    const r = rodar(JSON.stringify(erro), 1);

    assert.equal(r.status, 2, `deveria falhar para ${JSON.stringify(erro)}: ${r.stdout}`);
    assert.match(r.stderr, /pnpm audit/);
  }
});

test("saída vazia ou que não é JSON também falha (exit 2)", () => {
  assert.equal(rodar("").status, 2);
  assert.equal(rodar("<html>502 Bad Gateway</html>", 1).status, 2);
});
