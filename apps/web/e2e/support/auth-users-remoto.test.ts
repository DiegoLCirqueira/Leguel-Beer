import { describe, expect, it } from "vitest";
import {
  sqlAuthUsersRemoto,
  urlsDoSupabaseParaOServico,
  vaiEspelharAuthUsers,
} from "./auth-users-remoto";

const SUPABASE = "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const SERVICO = "postgresql://postgres:postgres@127.0.0.1:5432/postgres";

describe("vaiEspelharAuthUsers: só no CI, com banco local, e só quando a API usa outro Postgres que o do Auth", () => {
  const CI = { CI: "1", SUPABASE_URL: "http://127.0.0.1:54321" };

  it("no CI, com o Postgres do serviço (127.0.0.1) e o Supabase local, espelha", () => {
    expect(vaiEspelharAuthUsers({ ...CI, DATABASE_URL: SERVICO })).toBe(true);
    expect(
      vaiEspelharAuthUsers({
        ...CI,
        DATABASE_URL: "postgresql://postgres:postgres@localhost:5432/postgres",
      }),
    ).toBe(true);
  });

  it("fora do CI não faz nada, mesmo com DATABASE_URL local e Supabase", () => {
    expect(vaiEspelharAuthUsers({ DATABASE_URL: SERVICO, SUPABASE_URL: CI.SUPABASE_URL })).toBe(
      false,
    );
    expect(vaiEspelharAuthUsers({ ...CI, CI: "", DATABASE_URL: SERVICO })).toBe(false);
  });

  it("host remoto no DATABASE_URL (um banco de produção exportado) não faz nada, nem no CI", () => {
    expect(
      vaiEspelharAuthUsers({
        ...CI,
        DATABASE_URL: "postgresql://postgres:segredo@db.exemplo.supabase.co:5432/postgres",
      }),
    ).toBe(false);
    expect(
      vaiEspelharAuthUsers({
        ...CI,
        DATABASE_URL:
          "postgresql://postgres.abc:segredo@aws-0-sa-east-1.pooler.supabase.com:6543/postgres",
      }),
    ).toBe(false);
  });

  it("no local, sem DATABASE_URL (a API usa o Postgres do Supabase), não faz nada", () => {
    expect(vaiEspelharAuthUsers(CI)).toBe(false);
  });

  it("sem Supabase local (os cenários de acesso são pulados), não faz nada", () => {
    expect(vaiEspelharAuthUsers({ CI: "1", DATABASE_URL: SERVICO })).toBe(false);
  });

  it("com a API já no Postgres do Supabase (mesmo host e porta), não faz nada", () => {
    expect(vaiEspelharAuthUsers({ ...CI, DATABASE_URL: SUPABASE })).toBe(false);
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

describe("urlsDoSupabaseParaOServico: o Postgres do serviço roda em Docker, então 127.0.0.1 não é o runner", () => {
  it("tenta o gateway do Docker, o host.docker.internal e, por último, o endereço original", () => {
    expect(urlsDoSupabaseParaOServico({}).map((u) => new URL(u).hostname)).toEqual([
      "172.17.0.1",
      "host.docker.internal",
      "127.0.0.1",
    ]);
  });

  it("mantém porta, banco e credenciais; SUPABASE_DB_HOST escolhe um endereço só", () => {
    const [url] = urlsDoSupabaseParaOServico({ SUPABASE_DB_HOST: "10.0.0.5" });
    expect(url).toBe("postgresql://postgres:postgres@10.0.0.5:54322/postgres");
    expect(urlsDoSupabaseParaOServico({ SUPABASE_DB_HOST: "10.0.0.5" })).toHaveLength(1);
  });

  it("o servidor remoto desiste de conexão parada em 3 s", () => {
    expect(sqlAuthUsersRemoto(SUPABASE)).toContain("connect_timeout '3'");
  });
});
