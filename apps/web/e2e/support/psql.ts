import { execFileSync } from "node:child_process";

/** psql no banco da API: no CI, o service container (DATABASE_URL); no local, o Postgres do Supabase no Docker. */
export function psql(sql: string): string {
  const saida = process.env.DATABASE_URL
    ? execFileSync("psql", [process.env.DATABASE_URL, "-At", "-c", sql])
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
