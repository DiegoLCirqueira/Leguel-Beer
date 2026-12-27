import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { PrismaService } from "../../../common/prisma/prisma.service.js";
import { InMemoryAuthAdmin } from "../testing/in-memory.js";
import { PrismaProfileRepository } from "./prisma-profile-repository.js";
import { seedAdmin } from "./seed-admin.js";

describe("seedAdmin (banco real)", () => {
  const prisma = new PrismaService();
  const email = `seed-${Date.now()}@leguele.test`;
  const env = {
    ADMIN_EMAIL: email,
    ADMIN_SEED_PASSWORD: "senha-de-teste-123456",
    SUPABASE_URL: "http://127.0.0.1:54321",
    SUPABASE_SERVICE_ROLE_KEY: "chave-de-teste",
    // O seed só confere que o banco é local (o host precisa estar em LOCAL_HOSTS; no Docker o de verdade é
    // host.docker.internal, que não vale): o host fica local e o NOME é o do banco de teste do agente, que a
    // config de integração põe em DATABASE_URL (vem de TEST_DATABASE_URL).
    DATABASE_URL: `postgresql://postgres:postgres@127.0.0.1:54322${new URL(process.env["DATABASE_URL"] ?? "postgresql://x@127.0.0.1/leguele_test").pathname}`,
  };

  afterAll(async () => {
    await prisma.profile.deleteMany({ where: { email } });
    await prisma.onModuleDestroy();
  });

  it("cria a conta e grava o perfil admin; rodar de novo não duplica", async () => {
    const auth = new InMemoryAuthAdmin(() => randomUUID());
    const deps = { auth, profiles: new PrismaProfileRepository(prisma) };

    const first = await seedAdmin(env, deps);
    const second = await seedAdmin(env, deps);

    expect(first.created).toBe(true);
    expect(second.created).toBe(false);
    expect(auth.users).toHaveLength(1);
    expect(await prisma.profile.findMany({ where: { email } })).toEqual([
      expect.objectContaining({ id: first.userId, role: "ADMIN" }),
    ]);
  });

  it("falha apontando a variável que falta, sem imprimir valores", async () => {
    const attempt = seedAdmin({ ...env, ADMIN_SEED_PASSWORD: "" }, {});

    await expect(attempt).rejects.toThrow(/ADMIN_SEED_PASSWORD/);
    await expect(attempt).rejects.not.toThrow(/senha-de-teste-123456/);
  });

  it("recusa rodar contra um Supabase que não é local, sem criar nada", async () => {
    const auth = new InMemoryAuthAdmin();
    const attempt = seedAdmin(
      { ...env, SUPABASE_URL: "https://abc.supabase.co" },
      { auth, profiles: new PrismaProfileRepository(prisma) },
    );

    await expect(attempt).rejects.toThrow(/SUPABASE_URL.*local/);
    expect(auth.users).toHaveLength(0);
  });

  it("recusa rodar contra um banco que não é local, sem criar nada", async () => {
    const auth = new InMemoryAuthAdmin();
    const attempt = seedAdmin(
      { ...env, DATABASE_URL: "postgresql://u:p@db.abc.supabase.co:5432/postgres" },
      { auth, profiles: new PrismaProfileRepository(prisma) },
    );

    await expect(attempt).rejects.toThrow(/DATABASE_URL.*local/);
    expect(auth.users).toHaveLength(0);
  });

  it("recusa rodar sem DATABASE_URL: sem saber o banco, não cria nada", async () => {
    const auth = new InMemoryAuthAdmin();
    const attempt = seedAdmin(
      { ...env, DATABASE_URL: undefined },
      { auth, profiles: new PrismaProfileRepository(prisma) },
    );

    await expect(attempt).rejects.toThrow(/DATABASE_URL/);
    expect(auth.users).toHaveLength(0);
  });
});
