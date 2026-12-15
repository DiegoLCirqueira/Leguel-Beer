import assert from "node:assert/strict";
import { test } from "node:test";
import { avaliarAuditoria } from "./audit-gate-lib.mjs";

const aviso = (id, severity, modulo = "pacote-x") => ({
  github_advisory_id: id,
  severity,
  module_name: modulo,
  title: `Falha em ${modulo}`,
});
const excecao = (extra = {}) => ({
  id: "GHSA-aaaa-bbbb-cccc",
  pacote: "pacote-x",
  motivo: "sem correção na mesma versão maior",
  quem: "Back",
  registrado: "2026-12-16",
  ate: "2027-01-15",
  ...extra,
});
const avaliar = (advisories, excecoes = [], hoje = "2026-12-20") =>
  avaliarAuditoria({ advisories, excecoes, hoje });

test("sem avisos e sem exceções, passa", () => {
  assert.deepEqual(avaliar({}), { erros: [], excecoesNoPrazo: 0 });
});

test("aviso alto ou crítico sem exceção reprova, com id, gravidade e pacote", () => {
  const { erros } = avaliar({
    1: aviso("GHSA-aaaa-bbbb-cccc", "high"),
    2: aviso("GHSA-dddd-eeee-ffff", "critical", "outro"),
  });

  assert.equal(erros.length, 2);
  assert.match(erros[0], /GHSA-aaaa-bbbb-cccc \(high\) em pacote-x/);
  assert.match(erros[1], /GHSA-dddd-eeee-ffff \(critical\) em outro/);
});

test("aviso moderado ou baixo não reprova", () => {
  const { erros } = avaliar({
    1: aviso("GHSA-aaaa-bbbb-cccc", "moderate"),
    2: aviso("GHSA-dddd-eeee-ffff", "low"),
  });

  assert.deepEqual(erros, []);
});

test("exceção no prazo libera só o aviso do mesmo id", () => {
  const { erros, excecoesNoPrazo } = avaliar(
    { 1: aviso("GHSA-aaaa-bbbb-cccc", "high"), 2: aviso("GHSA-dddd-eeee-ffff", "high") },
    [excecao()],
  );

  assert.equal(excecoesNoPrazo, 1);
  assert.equal(erros.length, 1);
  assert.match(erros[0], /GHSA-dddd-eeee-ffff/);
});

test("exceção vencida volta a reprovar o aviso e acusa o vencimento", () => {
  const { erros } = avaliar({ 1: aviso("GHSA-aaaa-bbbb-cccc", "high") }, [excecao()], "2027-01-16");

  assert.ok(erros.some((e) => /vencida em 2027-01-15/.test(e)));
  assert.ok(erros.some((e) => /GHSA-aaaa-bbbb-cccc \(high\)/.test(e)));
});

test("a exceção vale no último dia do prazo", () => {
  const { erros } = avaliar({ 1: aviso("GHSA-aaaa-bbbb-cccc", "high") }, [excecao()], "2027-01-15");

  assert.deepEqual(erros, []);
});

test("prazo maior que 30 dias reprova, mesmo com o aviso coberto", () => {
  const { erros } = avaliar({}, [excecao({ ate: "2027-02-20" })]);

  assert.ok(erros.some((e) => /prazo deve ser de 1 a 30 dias/.test(e)));
});

test("exceção sem registrado, sem motivo ou sem quem reprova", () => {
  for (const campo of ["registrado", "motivo", "quem"]) {
    const { erros } = avaliar({}, [excecao({ [campo]: undefined })]);

    assert.ok(
      erros.some((e) => e.includes(campo)),
      `sem ${campo}`,
    );
  }
});

test("usa o id numérico quando o aviso não traz o do GitHub", () => {
  const { erros } = avaliar({ 7: { id: 1234, severity: "high", module_name: "p", title: "t" } });

  assert.match(erros[0], /1234 \(high\) em p/);
});
