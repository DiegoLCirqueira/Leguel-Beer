import { describe, expect, it } from "vitest";
import { sqlAuthUsersRemoto, vaiEspelharAuthUsers } from "./auth-users-remoto";

const SUPABASE = "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const SERVICO = "postgresql://postgres:postgres@127.0.0.1:5432/postgres";

describe("vaiEspelharAuthUsers: só quando a API usa um Postgres diferente do Auth", () => {
  it("no CI, com o Postgres do serviço e o Supabase local, espelha", () => {
    expect(
      vaiEspelharAuthUsers({ DATABASE_URL: SERVICO, SUPABASE_URL: "http://127.0.0.1:54321" }),
    ).toBe(true);
  });

  it("no local, sem DATABASE_URL (a API usa o Postgres do Supabase), não faz nada", () => {
    expect(vaiEspelharAuthUsers({ SUPABASE_URL: "http://127.0.0.1:54321" })).toBe(false);
  });

  it("sem Supabase local (os cenários de acesso são pulados), não faz nada", () => {
    expect(vaiEspelharAuthUsers({ DATABASE_URL: SERVICO })).toBe(false);
  });

  it("com a API já no Postgres do Supabase (mesmo host e porta), não faz nada", () => {
    expect(
      vaiEspelharAuthUsers({ DATABASE_URL: SUPABASE, SUPABASE_URL: "http://127.0.0.1:54321" }),
    ).toBe(false);
  });
});

describe("sqlAuthUsersRemoto: auth.users do serviço aponta para o do Supabase local", () => {
  const sql = sqlAuthUsersRemoto(SUPABASE);

  it("cria o servidor remoto com o host, a porta e o banco do Supabase", () => {
    expect(sql).toContain("CREATE SERVER");
    expect(sql).toContain("host '127.0.0.1'");
    expect(sql).toContain("port '54322'");
    expect(sql).toContain("dbname 'postgres'");
  });

  it("mapeia o usuário e a senha do Supabase e cria auth.users como tabela remota só com as colunas lidas", () => {
    expect(sql).toContain("user 'postgres'");
    expect(sql).toContain("password 'postgres'");
    expect(sql).toMatch(
      /CREATE FOREIGN TABLE auth\.users \(\s*id uuid,\s*email text,\s*email_confirmed_at timestamptz\s*\)/,
    );
    expect(sql).toContain("schema_name 'auth'");
    expect(sql).toContain("table_name 'users'");
  });

  it("pode rodar de novo: recria o servidor sem falhar", () => {
    expect(sql).toContain("DROP SERVER IF EXISTS");
    expect(sql).toContain("CREATE EXTENSION IF NOT EXISTS postgres_fdw");
    expect(sql).toContain("CREATE SCHEMA IF NOT EXISTS auth");
  });

  it("aspas na senha não quebram o SQL", () => {
    expect(sqlAuthUsersRemoto("postgresql://postgres:s'enha@127.0.0.1:54322/postgres")).toContain(
      "password 's''enha'",
    );
  });
});
