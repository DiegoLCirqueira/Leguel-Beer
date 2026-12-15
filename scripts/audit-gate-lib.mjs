// Regras da porta do `pnpm audit` (LB-111), sem E/S: recebem os avisos e as exceções e devolvem os erros.
// Exceção (.github/audit-excecoes.json): { id, pacote, motivo, quem, registrado, ate } com datas AAAA-MM-DD,
// `ate` no máximo 30 dias depois de `registrado`; vencida, volta a falhar.

const DIA_MS = 86_400_000;
const GRAVES = new Set(["high", "critical"]);
const OBRIGATORIOS = ["id", "pacote", "motivo", "quem", "registrado", "ate"];

export function avaliarAuditoria({ advisories, excecoes, hoje }) {
  const erros = [];
  for (const e of excecoes) {
    const rotulo = e.id ?? "(exceção sem id)";
    for (const campo of OBRIGATORIOS) {
      if (typeof e[campo] !== "string" || e[campo].trim() === "") {
        erros.push(`${rotulo}: falta o campo "${campo}" na exceção`);
      }
    }
    const dias = (Date.parse(e.ate) - Date.parse(e.registrado)) / DIA_MS;
    if (!(dias > 0 && dias <= 30)) {
      erros.push(
        `${rotulo}: prazo deve ser de 1 a 30 dias (registrado ${e.registrado}, até ${e.ate})`,
      );
    }
    if (e.ate < hoje) {
      erros.push(
        `${rotulo}: exceção vencida em ${e.ate}; atualize a dependência ou renove com motivo`,
      );
    }
  }
  const noPrazo = new Set(excecoes.filter((e) => e.ate >= hoje).map((e) => e.id));

  for (const a of Object.values(advisories)) {
    if (!GRAVES.has(a.severity)) continue;
    const id = a.github_advisory_id ?? String(a.id);
    if (!noPrazo.has(id)) erros.push(`${id} (${a.severity}) em ${a.module_name}: ${a.title}`);
  }
  return { erros, excecoesNoPrazo: noPrazo.size };
}

const objeto = (v) => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * A saída de `pnpm audit --json` só vale se for o relatório completo (`advisories` e `metadata`, sem
 * `error`). Qualquer outra forma (erro do registro, limite de consultas, corpo parcial) devolve o motivo,
 * e a porta falha em vez de tratar a ausência de avisos como auditoria limpa.
 */
export function problemaNaSaida(saida) {
  if (!objeto(saida)) return "a saída não é um objeto JSON";
  if ("error" in saida) return `o pnpm devolveu erro: ${JSON.stringify(saida.error)}`;
  if (!objeto(saida.advisories)) return 'a saída não tem "advisories"';
  if (!objeto(saida.metadata)) return 'a saída não tem "metadata"';
  return null;
}
