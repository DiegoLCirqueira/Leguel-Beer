import { execFileSync } from "node:child_process";

/** Postgres do Supabase CLI no CI e no local (as chaves de desenvolvimento dele não são segredo). */
const SUPABASE_DB_PADRAO = "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

type Ambiente = Record<string, string | undefined>;

/** O service container do CI é publicado no próprio runner. */
const HOSTS_LOCAIS = new Set(["127.0.0.1", "localhost", "[::1]", "::1"]);

const entre = (url: string) => {
  const { hostname, port } = new URL(url);
  return `${hostname}:${port || "5432"}`;
};

/**
 * No CI a API do E2E usa o Postgres do service container, sem o Auth, e o cadastro real cria o usuário no
 * Postgres do Supabase local: `auth.users` da API fica vazio (ou nem existe) e `POST /me/profile`, que
 * confere a conta no Auth, não a acha. Só espelha quando a API usa outro Postgres que o do Supabase; no
 * local (sem DATABASE_URL, a API usa o próprio Postgres do Supabase), fora do CI, com host remoto e sem Supabase local não faz nada.
 */
export function vaiEspelharAuthUsers(env: Ambiente): boolean {
  // Só no CI e só com banco local: o espelho faz DROP SERVER e CREATE FOREIGN TABLE, o que não pode
  // acontecer num DATABASE_URL de produção exportado por engano na máquina de alguém.
  if (!env.CI || !env.DATABASE_URL || !env.SUPABASE_URL) return false;
  if (!HOSTS_LOCAIS.has(new URL(env.DATABASE_URL).hostname)) return false;
  return entre(env.DATABASE_URL) !== entre(env.SUPABASE_DB_URL ?? SUPABASE_DB_PADRAO);
}

/**
 * Quem abre a conexão é o Postgres do service container (que roda em Docker), não o runner: nele
 * `127.0.0.1` é o próprio container. O Supabase CLI publica a 54322 no host, que o container alcança
 * pelo gateway da rede padrão do Docker (172.17.0.1 no runner Linux) ou por `host.docker.internal`
 * (Docker Desktop); `127.0.0.1` fica por último (Postgres e Supabase na mesma máquina, sem Docker).
 */
export function urlsDoSupabaseParaOServico(env: Ambiente): string[] {
  const base = new URL(env.SUPABASE_DB_URL ?? SUPABASE_DB_PADRAO);
  const hosts = env.SUPABASE_DB_HOST
    ? [env.SUPABASE_DB_HOST]
    : ["172.17.0.1", "host.docker.internal", base.hostname];
  return hosts.map((host) => {
    const url = new URL(base);
    url.hostname = host;
    return url.toString();
  });
}

const literal = (valor: string) => `'${valor.replaceAll("'", "''")}'`;

/**
 * SQL (idempotente) que faz `auth.users` do Postgres da API ser uma tabela remota (postgres_fdw) do
 * `auth.users` do Supabase local, só com as colunas que a API lê (id, email e email_confirmed_at). É
 * ao vivo: o usuário criado pelo cadastro aparece na hora, sem cópia nem espera.
 */
export function sqlAuthUsersRemoto(supabaseDbUrl: string): string {
  const url = new URL(supabaseDbUrl);
  return `
CREATE EXTENSION IF NOT EXISTS postgres_fdw;
CREATE SCHEMA IF NOT EXISTS auth;
DROP SERVER IF EXISTS gotrue_local CASCADE;
CREATE SERVER gotrue_local FOREIGN DATA WRAPPER postgres_fdw
  OPTIONS (host ${literal(url.hostname)}, port ${literal(url.port || "5432")}, dbname ${literal(url.pathname.slice(1))}, connect_timeout '3');
CREATE USER MAPPING FOR CURRENT_USER SERVER gotrue_local
  OPTIONS (user ${literal(decodeURIComponent(url.username))}, password ${literal(decodeURIComponent(url.password))});
CREATE FOREIGN TABLE auth.users (
  id uuid,
  email text,
  email_confirmed_at timestamptz
) SERVER gotrue_local OPTIONS (schema_name 'auth', table_name 'users');
`;
}

/** Aplica o espelho no Postgres da API (DATABASE_URL), quando for o caso; usa o primeiro endereço do Supabase que responder. */
export function espelharAuthUsers(env: Ambiente = process.env): boolean {
  if (!vaiEspelharAuthUsers(env) || !env.DATABASE_URL) return false;
  const banco = env.DATABASE_URL;
  const psql = (sql: string) =>
    execFileSync("psql", [banco, "-v", "ON_ERROR_STOP=1", "-q", "-At", "-c", sql], {
      stdio: ["ignore", "ignore", "pipe"],
    });
  const falhas: string[] = [];
  for (const url of urlsDoSupabaseParaOServico(env)) {
    try {
      psql(sqlAuthUsersRemoto(url));
      psql("SELECT 1 FROM auth.users LIMIT 1");
      return true;
    } catch (erro) {
      falhas.push(`${new URL(url).hostname}: ${String((erro as Error).message).split("\n")[0]}`);
    }
  }
  throw new Error(
    `auth.users do Supabase local inalcançável pelo Postgres da API (${falhas.join("; ")})`,
  );
}
