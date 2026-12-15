// Porta do `pnpm audit` (LB-111): falha em aviso alto ou crítico de dependência de produção, salvo
// exceção registrada em .github/audit-excecoes.json e dentro do prazo. As regras estão em audit-gate-lib.mjs.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { avaliarAuditoria } from "./audit-gate-lib.mjs";

const hoje = process.env.AUDIT_HOJE ?? new Date().toISOString().slice(0, 10);
const excecoes = JSON.parse(readFileSync(".github/audit-excecoes.json", "utf8"));

const r = spawnSync("pnpm", ["audit", "--prod", "--audit-level", "high", "--json"], {
  encoding: "utf8",
  maxBuffer: 64 * 1024 * 1024,
});
// O pnpm sai com código diferente de zero quando acha aviso; o que vale é o JSON. Sem JSON (registro
// fora do ar, por exemplo), falha de forma explícita em vez de passar em silêncio.
let advisories;
try {
  ({ advisories = {} } = JSON.parse(r.stdout));
} catch {
  console.error(`pnpm audit sem JSON válido (código ${r.status}): ${r.stderr || r.stdout}`);
  process.exit(2);
}

const { erros, excecoesNoPrazo } = avaliarAuditoria({ advisories, excecoes, hoje });
if (erros.length > 0) {
  console.error(`pnpm audit reprovado:\n- ${erros.join("\n- ")}`);
  process.exit(1);
}
console.log(`pnpm audit ok (${excecoesNoPrazo} exceção(ões) no prazo)`);
