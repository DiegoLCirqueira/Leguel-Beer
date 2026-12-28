import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import { APP_FILTER, APP_PIPE } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CommonModule } from "../../../common/common.module.js";
import { AccountRateLimiter } from "../../../common/http/account-rate-limiter.js";
import { AllExceptionsFilter } from "../../../common/http/all-exceptions.filter.js";
import { PrismaModule } from "../../../common/prisma/prisma.module.js";
import { PrismaService } from "../../../common/prisma/prisma.service.js";
import { resetDatabase } from "../../../common/testing/database.js";
import { createTestTokens } from "../../../common/testing/tokens.js";
import { ZodValidationPipe } from "../../../common/validation/zod-validation.pipe.js";
import { AccountModule } from "../../account/account.module.js";
import { TOKEN_VERIFIER } from "../../account/account.tokens.js";
import { JwksTokenVerifier } from "../../account/infrastructure/jwks-token-verifier.js";
import { CatalogModule } from "../catalog.module.js";

describe("limite por conta nas escritas do admin de categorias (HTTP, banco real)", () => {
  const tokens = createTestTokens();
  const WRITE_LIMIT = 30;
  const unknownId = "0b8f3c1e-5a3d-4f6e-9a7b-1c2d3e4f5a6b";
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const verifier = new JwksTokenVerifier("http://jwks.test", tokens.issuer, (() =>
      Promise.resolve(new Response(JSON.stringify(tokens.jwks)))) as typeof fetch);
    const moduleRef = await Test.createTestingModule({
      imports: [CommonModule, PrismaModule, AccountModule, CatalogModule],
      providers: [
        { provide: APP_FILTER, useClass: AllExceptionsFilter },
        { provide: APP_PIPE, useClass: ZodValidationPipe },
      ],
    })
      .overrideProvider(TOKEN_VERIFIER)
      .useValue(verifier)
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    app.get(AccountRateLimiter, { strict: false }).reset();
    await prisma.profile.create({
      data: { id: tokens.adminId, email: "admin@leguele.test", role: "ADMIN" },
    });
  });

  afterAll(() => app.close());

  const send = (
    method: "post" | "patch" | "delete" | "get",
    path: string,
    body?: object,
    token = tokens.admin(),
  ) => {
    const server = request(app.getHttpServer());
    const req =
      method === "post"
        ? server.post(path)
        : method === "patch"
          ? server.patch(path)
          : method === "delete"
            ? server.delete(path)
            : server.get(path);
    return req.set("Authorization", `Bearer ${token}`).send(body);
  };

  it("criar, editar e apagar dividem 30 por minuto (admin-category-write) e ler não gasta", async () => {
    // Pedidos que falham de propósito: a cota conta a tentativa, não o sucesso.
    for (let i = 0; i < WRITE_LIMIT / 3; i++) {
      expect((await send("post", "/admin/categorias", {})).status).toBe(400);
      expect((await send("patch", `/admin/categorias/${unknownId}`, {})).status).toBe(400);
      expect((await send("delete", `/admin/categorias/${unknownId}`)).status).toBe(404);
      // Ler no meio das escritas não gasta cota: se gastasse, a 30ª escrita já seria 429.
      expect((await send("get", "/admin/categorias")).status).toBe(200);
    }

    const posted = await send("post", "/admin/categorias", { nome: "Sours" });
    const patched = await send("patch", `/admin/categorias/${unknownId}`, { nome: "Sours" });
    const deleted = await send("delete", `/admin/categorias/${unknownId}`);

    for (const response of [posted, patched, deleted]) {
      expect(response.status).toBe(429);
      expect(response.body).toMatchObject({ code: "TOO_MANY_REQUESTS" });
    }
    expect(await prisma.category.count()).toBe(0);
    // Mesmo com as escritas barradas, a leitura segue livre.
    expect((await send("get", "/admin/categorias")).status).toBe(200);
  });

  it("a cota é por conta: outro admin não é barrado quando o primeiro já está em 429", async () => {
    const otherAdminId = randomUUID();
    await prisma.profile.create({
      data: { id: otherAdminId, email: "outro-admin@leguele.test", role: "ADMIN" },
    });
    const otherAdmin = tokens.custom({ sub: otherAdminId, email: "outro-admin@leguele.test" });
    for (let i = 0; i < WRITE_LIMIT; i++) await send("post", "/admin/categorias", {});
    expect((await send("post", "/admin/categorias", {})).status).toBe(429);

    const other = await send("post", "/admin/categorias", {}, otherAdmin);

    expect(other.status).toBe(400);
  });
});
