const SUPABASE_LOCAL = "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

/**
 * Banco da suíte das políticas das fotos. O esquema `storage` e os papéis só existem no Postgres do
 * Supabase (o banco `postgres`, o de DESENVOLVIMENTO), então ela não pode usar um banco `_test`. A
 * suíte roda numa transação que nunca é confirmada, mas ainda abre locks nesse banco: fora do CI só
 * roda com a URL explícita, para ninguém tocar o banco de dev por acidente.
 */
export function storageDatabaseUrl(env: Record<string, string | undefined>): string {
  const explicit = env["TEST_STORAGE_DATABASE_URL"];
  if (explicit) return explicit;
  if (env["CI"] === "true" || env["CI"] === "1") return SUPABASE_LOCAL;
  throw new Error(
    `A suíte das políticas das fotos roda no Postgres do Supabase local (o banco de desenvolvimento, dentro de uma transação desfeita). Fora do CI informe TEST_STORAGE_DATABASE_URL, por exemplo ${SUPABASE_LOCAL}`,
  );
}
