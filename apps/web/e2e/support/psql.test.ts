import { describe, expect, it } from "vitest";
import { bancoDoE2E } from "./psql";

describe("bancoDoE2E: o E2E só roda SQL em banco local", () => {
  it.each([
    "postgresql://postgres:postgres@127.0.0.1:5432/postgres",
    "postgresql://postgres:postgres@localhost:54322/postgres",
    "postgresql://postgres:postgres@[::1]:5432/postgres",
  ])("aceita o banco local %s", (url) => {
    expect(bancoDoE2E({ DATABASE_URL: url })).toBe(url);
  });

  it("sem DATABASE_URL (ou vazio) devolve undefined: o local usa o Postgres do Supabase no Docker", () => {
    expect(bancoDoE2E({})).toBeUndefined();
    expect(bancoDoE2E({ DATABASE_URL: "" })).toBeUndefined();
  });

  it.each([
    "postgresql://postgres:segredo-de-producao@db.exemplo.supabase.co:5432/postgres",
    "postgresql://u:p@aws-0-sa-east-1.pooler.supabase.com:6543/postgres",
    "postgresql://u:p@localhost.evil.com:5432/postgres",
    "postgresql://u:p@127.0.0.1.evil.com:5432/postgres",
    "postgresql://u:p@10.0.0.5:5432/postgres",
  ])("recusa o host que não é local (%s) com erro claro e sem mostrar a senha", (url) => {
    let erro: Error | undefined;
    try {
      bancoDoE2E({ DATABASE_URL: url });
    } catch (e) {
      erro = e as Error;
    }

    expect(erro?.message).toMatch(/DATABASE_URL/);
    expect(erro?.message).toMatch(/localhost|127\.0\.0\.1/);
    expect(erro?.message).not.toContain("segredo-de-producao");
    expect(erro?.message).not.toContain(":p@");
    expect(erro?.message).toContain(new URL(url).hostname);
  });

  it("uma URL que nem dá para ler também é recusada, sem repetir o texto recebido", () => {
    expect(() => bancoDoE2E({ DATABASE_URL: "postgres senha=abc123 host=x" })).toThrow(
      /DATABASE_URL/,
    );
    try {
      bancoDoE2E({ DATABASE_URL: "postgres senha=abc123 host=x" });
    } catch (e) {
      expect((e as Error).message).not.toContain("abc123");
    }
  });
});
