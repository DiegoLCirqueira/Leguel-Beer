import { configuracaoPublicaDeEntregaSchema } from "@leguele/shared";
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
import { DeliveryModule } from "../delivery.module.js";
import { seedDeliverySettings } from "../infrastructure/seed-delivery-settings.js";

describe("GET /entrega/configuracao (HTTP, banco real)", () => {
  const tokens = createTestTokens();
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const verifier = new JwksTokenVerifier("http://jwks.test", tokens.issuer, (() =>
      Promise.resolve(new Response(JSON.stringify(tokens.jwks)))) as typeof fetch);
    const moduleRef = await Test.createTestingModule({
      imports: [CommonModule, PrismaModule, AccountModule, DeliveryModule],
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
  });

  afterAll(() => app.close());

  it("é pública: sem token devolve só as quatro configurações, sem a origem da cervejaria", async () => {
    await seedDeliverySettings(prisma);

    const response = await request(app.getHttpServer()).get("/entrega/configuracao");

    expect(response.status).toBe(200);
    expect(configuracaoPublicaDeEntregaSchema.parse(response.body)).toEqual({
      taxaBaseCentavos: 500,
      valorPorKmCentavos: 150,
      raioMaximoMetros: 25_000,
      freteGratisMinimoCentavos: 15_000,
    });
    expect(Object.keys(response.body).sort()).toEqual([
      "freteGratisMinimoCentavos",
      "raioMaximoMetros",
      "taxaBaseCentavos",
      "valorPorKmCentavos",
    ]);
    expect(JSON.stringify(response.body)).not.toMatch(/lat|lng|long|origem/i);
  });

  it("acompanha o que o admin mudar nas configurações", async () => {
    await seedDeliverySettings(prisma);
    await prisma.deliverySettings.update({ where: { id: 1 }, data: { perKmFeeCents: 200 } });

    const response = await request(app.getHttpServer()).get("/entrega/configuracao");

    expect(response.body.valorPorKmCentavos).toBe(200);
  });

  it("sem a linha de configurações responde 503 DELIVERY_SETTINGS_MISSING, sem detalhe interno", async () => {
    const response = await request(app.getHttpServer()).get("/entrega/configuracao");

    expect(response.status).toBe(503);
    expect(response.body.code).toBe("DELIVERY_SETTINGS_MISSING");
  });
});
