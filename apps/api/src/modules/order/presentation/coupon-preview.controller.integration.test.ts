import { previaDoCupomSchema } from "@leguele/shared";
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
import { DeliveryModule } from "../../delivery/delivery.module.js";
import { FridgeModule } from "../../fridge/fridge.module.js";
import { OrderModule } from "../order.module.js";

describe("POST /me/cupom (HTTP, banco real)", () => {
  const tokens = createTestTokens();
  let app: INestApplication;
  let prisma: PrismaService;
  let beerId: string;

  beforeAll(async () => {
    const verifier = new JwksTokenVerifier("http://jwks.test", tokens.issuer, (() =>
      Promise.resolve(new Response(JSON.stringify(tokens.jwks)))) as typeof fetch);
    const moduleRef = await Test.createTestingModule({
      imports: [
        CommonModule,
        PrismaModule,
        AccountModule,
        FridgeModule,
        DeliveryModule,
        OrderModule,
      ],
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
      data: {
        id: tokens.customerId,
        email: "cliente@leguele.test",
        nome: "Ana Souza",
        termsVersion: "2026-10-30",
        privacyVersion: "2026-10-30",
        termsAcceptedAt: new Date("2026-10-30T12:00:00.000Z"),
      },
    });
    const category = await prisma.category.create({
      data: { slug: "ipa", name: "IPAs", order: 1 },
    });
    beerId = (
      await prisma.beer.create({
        data: {
          slug: "mare-alta",
          name: "Maré Alta",
          style: "American IPA",
          categoryId: category.id,
          abv: 5,
          ibu: 30,
          volumeMl: 500,
          priceCents: 4_000,
          stock: 50,
        },
      })
    ).id;
    await prisma.coupon.create({
      data: {
        code: "LEGUELE10",
        type: "PERCENT",
        value: 10,
        validUntil: new Date("2099-12-31"),
        minSubtotalCents: 8_000,
      },
    });
  });

  afterAll(() => app.close());

  const fillFridge = async (quantity: number, seenPriceCents = 4_000) => {
    const fridge = await prisma.fridge.create({ data: { profileId: tokens.customerId } });
    await prisma.fridgeItem.create({
      data: { fridgeId: fridge.id, beerId, quantity, seenPriceCents, position: 0 },
    });
  };

  const preview = (payload: object, token: string | null = tokens.customer()) => {
    const req = request(app.getHttpServer()).post("/me/cupom");
    if (token) req.set("Authorization", `Bearer ${token}`);
    return req.send(payload);
  };

  it("sem token responde 401", async () => {
    expect((await preview({ codigo: "LEGUELE10" }, null)).status).toBe(401);
  });

  it("devolve o desconto sobre a Geladeira da conta, sem gastar uso nem criar pedido", async () => {
    await fillFridge(2);

    const response = await preview({ codigo: " leguele10 ", subtotalCentavos: 1 });

    expect(response.status).toBe(200);
    expect(previaDoCupomSchema.parse(response.body)).toEqual({
      cupom: "LEGUELE10",
      subtotalCentavos: 8_000,
      descontoCentavos: 800,
    });
    expect((await prisma.coupon.findFirstOrThrow()).usedCount).toBe(0);
    expect(await prisma.order.count()).toBe(0);
  });

  it("usa o preço atual e não grava ajustes na Geladeira: o checkout ainda os mostra", async () => {
    await fillFridge(2, 3_000);

    const response = await preview({ codigo: "LEGUELE10" });

    expect(response.body).toMatchObject({ subtotalCentavos: 8_000 });
    expect((await prisma.fridgeItem.findFirstOrThrow()).seenPriceCents).toBe(3_000);
  });

  it("cupom que não vale responde 409 com o motivo e a mensagem", async () => {
    await fillFridge(1);

    const below = await preview({ codigo: "LEGUELE10" });
    const unknown = await preview({ codigo: "NAOEXISTE" });

    expect(below.status).toBe(409);
    expect(below.body).toMatchObject({ code: "COUPON_REJECTED", motivo: "minimo" });
    expect(below.body.message.replaceAll("\u00a0", " ")).toBe(
      "Válido para compras a partir de R$ 80,00.",
    );
    expect(unknown.body).toEqual({
      code: "COUPON_REJECTED",
      motivo: "invalido",
      message: "Cupom inválido.",
    });
  });

  it("Geladeira vazia responde 422 EMPTY_FRIDGE; sem código, 400", async () => {
    const empty = await preview({ codigo: "LEGUELE10" });

    expect(empty.status).toBe(422);
    expect(empty.body.code).toBe("EMPTY_FRIDGE");
    expect((await preview({})).status).toBe(400);
  });

  it("10 tentativas por minuto por conta; a 11ª responde 429 com a mensagem da spec", async () => {
    await fillFridge(2);
    for (let attempt = 0; attempt < 10; attempt += 1) {
      await preview({ codigo: `CHUTE${attempt}` }).expect(409);
    }

    const response = await preview({ codigo: "LEGUELE10" });

    expect(response.status).toBe(429);
    expect(response.body).toEqual({
      code: "TOO_MANY_REQUESTS",
      message: "Muitas tentativas. Aguarde um minuto.",
    });
  });
});
