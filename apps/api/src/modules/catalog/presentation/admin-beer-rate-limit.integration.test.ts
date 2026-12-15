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
import { PHOTO_STORAGE } from "../catalog.tokens.js";
import { InMemoryPhotoStorage } from "../testing/photo-fakes.js";

describe("limites por conta nas escritas do admin de cervejas (HTTP, banco real)", () => {
  const tokens = createTestTokens();
  const storage = new InMemoryPhotoStorage();
  let app: INestApplication;
  let prisma: PrismaService;
  let beerId: string;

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
      .overrideProvider(PHOTO_STORAGE)
      .useValue(storage)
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
    const category = await prisma.category.create({ data: { slug: "ipa", name: "IPA", order: 1 } });
    beerId = (
      await prisma.beer.create({
        data: {
          slug: "mare-alta",
          name: "Maré Alta",
          style: "IPA",
          categoryId: category.id,
          abv: 5,
          ibu: 30,
          volumeMl: 500,
          priceCents: 3000,
        },
      })
    ).id;
  });

  afterAll(() => app.close());

  const send = (method: "post" | "put" | "get", path: string, body?: object) => {
    const server = request(app.getHttpServer());
    const req =
      method === "post"
        ? server.post(path)
        : method === "put"
          ? server.put(path)
          : server.get(path);
    return req.set("Authorization", `Bearer ${tokens.admin()}`).send(body);
  };

  const PHOTO_LIMIT = 30;
  const WRITE_LIMIT = 30;

  it("pedir caminho de envio e publicar foto dividem 30 por minuto (admin-photo-upload)", async () => {
    for (let i = 0; i < PHOTO_LIMIT; i++) {
      expect((await send("post", "/admin/cervejas/foto/caminho")).status).toBe(201);
    }

    expect((await send("post", "/admin/cervejas/foto/caminho")).status).toBe(429);
    const publish = await send("post", `/admin/cervejas/${beerId}/foto`, {
      caminho: "0b8f3c1e-5a3d-4f6e-9a7b-1c2d3e4f5a6b.webp",
    });
    expect(publish.status).toBe(429);
    expect(publish.body).toMatchObject({ code: "TOO_MANY_REQUESTS" });
  });

  it("cadastrar e editar cerveja dividem 30 por minuto (admin-beer-write) e ler não gasta", async () => {
    const edit = { nome: "Maré Alta" };
    for (let i = 0; i < WRITE_LIMIT; i++) {
      // Corpo inválido de propósito: a cota conta a tentativa, não o sucesso.
      await send("put", `/admin/cervejas/${beerId}`, edit);
    }

    expect((await send("put", `/admin/cervejas/${beerId}`, edit)).status).toBe(429);
    expect((await send("post", "/admin/cervejas", {})).status).toBe(429);
    expect((await send("get", `/admin/cervejas/${beerId}`)).status).toBe(200);
  });
});
