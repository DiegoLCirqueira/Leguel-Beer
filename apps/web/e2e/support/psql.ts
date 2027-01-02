import { execFileSync } from "node:child_process";

/** O banco do E2E é sempre o local: o service container do CI e o Postgres local ficam no próprio runner/máquina. */
export const HOSTS_LOCAIS = new Set(["127.0.0.1", "localhost", "[::1]", "::1"]);

/** O libpq deixa host, hostaddr e service na query valerem mais que a autoridade da URL: só estes parâmetros passam. */
const PARAMETROS_PERMITIDOS = new Set(["sslmode"]);

/**
 * DATABASE_URL do E2E, ou `undefined` no local (o banco é o Postgres do Supabase no Docker). Recusa qualquer
 * host que não seja local: um DATABASE_URL de produção exportado por engano na máquina de alguém não pode
 * receber os UPDATE/INSERT do E2E. O erro cita só o host, nunca a URL (ela leva a senha).
 */
export function bancoDoE2E(env: Record<string, string | undefined>): string | undefined {
  const url = env.DATABASE_URL;
  if (!url) return undefined;
  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    throw new Error(
      "DATABASE_URL não é uma URL válida: o E2E só roda SQL em banco local (localhost ou 127.0.0.1).",
    );
  }
  for (const chave of new URL(url).searchParams.keys()) {
    if (!PARAMETROS_PERMITIDOS.has(chave)) {
      throw new Error(
        `DATABASE_URL traz o parâmetro "${chave}" na query: o libpq o usa no lugar do host da URL. O E2E só aceita sslmode (e só roda SQL em banco local).`,
      );
    }
  }
  if (!HOSTS_LOCAIS.has(host)) {
    throw new Error(
      `DATABASE_URL aponta para o host "${host}": o E2E só roda SQL em banco local (localhost ou 127.0.0.1). Desfaça o DATABASE_URL exportado (é um banco remoto?) antes de rodar.`,
    );
  }
  return url;
}

/** psql no banco da API: no CI, o service container (DATABASE_URL); no local, o Postgres do Supabase no Docker. */
export function psql(sql: string): string {
  const banco = bancoDoE2E(process.env);
  const saida = banco
    ? execFileSync("psql", [banco, "-At", "-c", sql])
    : execFileSync("docker", [
        "exec",
        "supabase_db_leguele-beer",
        "psql",
        "-U",
        "postgres",
        "-At",
        "-c",
        sql,
      ]);
  return saida.toString().trim();
}
