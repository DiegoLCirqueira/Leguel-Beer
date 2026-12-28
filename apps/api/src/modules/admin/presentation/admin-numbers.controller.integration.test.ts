import { numerosDoAdminSchema } from "@leguele/shared";
import type { INestApplication } from "@nestjs/common";
import { APP_FILTER, APP_PIPE } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CommonModule } from "../../../common/common.module.js";
import { AllExceptionsFilter } from "../../../common/http/all-exceptions.filter.js";
import { PrismaModule } from "../../../common/prisma/prisma.module.js";
import { PrismaService } from "../../../common/prisma/prisma.service.js";
import { resetDatabase } from "../../../common/testing/database.js";
import { createTestTokens } from "../../../common/testing/tokens.js";
import { ZodValidationPipe } from "../../../common/validation/zod-validation.pipe.js";
import { AccountModule } from "../../account/account.module.js";
import { TOKEN_VERIFIER } from "../../account/account.tokens.js";
import { JwksTokenVerifier } from "../../account/infrastructure/jwks-token-verifier.js";
import { AdminModule } from "../admin.module.js";

describe("GET /admin/numeros (HTTP, banco real)", () => {
  const tokens = createTestTokens();
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const verifier = new JwksTokenVerifier("http://jwks.test", tokens.issuer, (() =>
      Promise.resolve(new Response(JSON.stringify(tokens.jwks)))) as typeof fetch);
    const moduleRef = await Test.createTestingModule({
      imports: [CommonModule, PrismaModule, AccountModule, AdminModule],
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
    await prisma.profile.create({
      data: { id: tokens.adminId, email: "admin@leguele.test", role: "ADMIN" },
    });
    await prisma.profile.create({ data: { id: tokens.customerId, email: "cliente@leguele.test" } });
  });

  afterAll(() => app.close());

  const get = (path: string, token?: string) => {
    const req = request(app.getHttpServer()).get(path);
    return token ? req.set("Authorization", `Bearer ${token}`) : req;
  };

  it("sem token responde 401 e cliente comum 403, sem números", async () => {
    expect((await get("/admin/numeros")).status).toBe(401);
    const customer = await get("/admin/numeros", tokens.customer());
    expect(customer.status).toBe(403);
    expect(customer.body).not.toHaveProperty("porStatus");
  });

  it("o admin recebe o contrato, com 7 dias por padrão e 30 quando pede", async () => {
    const week = await get("/admin/numeros", tokens.admin());
    const month = await get("/admin/numeros?dias=30", tokens.admin());

    expect(week.status).toBe(200);
    expect(numerosDoAdminSchema.parse(week.body)).toMatchObject({
      dias: 7,
      totalDePedidos: 0,
      maisPedidas: [],
    });
    expect(week.body.porStatus).toHaveLength(6);
    expect(numerosDoAdminSchema.parse(month.body).dias).toBe(30);
  });

  it("outro valor de dias responde 400", async () => {
    const response = await get("/admin/numeros?dias=8", tokens.admin());

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("o total é a soma dos status e as mais pedidas saem em português", async () => {
    const category = await prisma.category.create({ data: { slug: "ipa", name: "IPA", order: 1 } });
    const beer = await prisma.beer.create({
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
    });
    for (const [index, status] of (["PAID", "CANCELLED"] as const).entries()) {
      await prisma.order.create({
        data: {
          number: `#LB00000${index}`,
          profileId: tokens.customerId,
          status,
          paymentMethod: "PIX",
          subtotalCents: 1,
          shippingCents: 0,
          totalCents: 1,
          expiresAt: new Date(),
          customerName: "Ana",
          customerPhone: "82999990000",
          shipZip: "57035000",
          shipStreet: "Rua",
          shipNumber: "1",
          shipDistrict: "Farol",
          shipCity: "Maceió",
          shipState: "AL",
          items: { create: { beerId: beer.id, name: "x", unitPriceCents: 1, quantity: 3 } },
        },
      });
    }

    const body = numerosDoAdminSchema.parse((await get("/admin/numeros", tokens.admin())).body);

    expect(body.totalDePedidos).toBe(2);
    expect(body.maisPedidas).toEqual([{ cervejaId: beer.id, nome: "Maré Alta", unidades: 3 }]);
    expect(JSON.stringify(body)).not.toMatch(/Ana|82999990000|Cents|faturamento/i);
  });
});
