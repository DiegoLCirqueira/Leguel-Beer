import {
  configuracoesDeEntregaDoAdminSchema,
  simulacaoDeFreteSchema,
  type ConfiguracoesDeEntrega,
} from "@leguele/shared";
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
import { PrismaProfileRepository } from "../../account/infrastructure/prisma-profile-repository.js";
import { FridgeModule } from "../../fridge/fridge.module.js";
import { DeliveryModule } from "../delivery.module.js";
import { GEOCODER, ROUTE_CALCULATOR } from "../delivery.tokens.js";
import { seedDeliverySettings } from "../infrastructure/seed-delivery-settings.js";
import { FakeGeocoder, FakeRouteCalculator } from "../testing/fake-maps.js";

const ENTRADA: ConfiguracoesDeEntrega = {
  origem: { cep: "57035-000", rua: "Rua do Sol", numero: "100", bairro: "Farol", cidade: "Maceió" },
  taxaBaseCentavos: 800,
  valorPorKmCentavos: 200,
  raioMaximoKm: 15,
  freteGratisMinimoCentavos: 20_000,
};

describe("/admin/entrega (HTTP, banco real, mapas fake)", () => {
  const tokens = createTestTokens();
  const geocoder = new FakeGeocoder();
  const router = new FakeRouteCalculator();
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const verifier = new JwksTokenVerifier("http://jwks.test", tokens.issuer, (() =>
      Promise.resolve(new Response(JSON.stringify(tokens.jwks)))) as typeof fetch);
    const moduleRef = await Test.createTestingModule({
      imports: [CommonModule, PrismaModule, AccountModule, FridgeModule, DeliveryModule],
      providers: [
        { provide: APP_FILTER, useClass: AllExceptionsFilter },
        { provide: APP_PIPE, useClass: ZodValidationPipe },
      ],
    })
      .overrideProvider(TOKEN_VERIFIER)
      .useValue(verifier)
      .overrideProvider(GEOCODER)
      .useValue(geocoder)
      .overrideProvider(ROUTE_CALCULATOR)
      .useValue(router)
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    app.get(AccountRateLimiter, { strict: false }).reset();
    await resetDatabase(prisma);
    await new PrismaProfileRepository(prisma).ensureRole(
      { id: tokens.adminId, email: "admin@leguele.test" },
      "admin",
    );
    await prisma.profile.create({ data: { id: tokens.customerId, email: "cliente@leguele.test" } });
    await seedDeliverySettings(prisma);
    geocoder.received.length = 0;
    router.received.length = 0;
    geocoder.respondWith({ latitude: -9.65, longitude: -35.74 });
    router.respondWith(5_200);
  });

  afterAll(() => app.close());

  const call = (
    method: "get" | "put" | "post",
    path: string,
    token: string | null = tokens.admin(),
    body?: object,
  ) => {
    const req = request(app.getHttpServer())[method](`/admin/entrega${path}`);
    if (token) req.set("Authorization", `Bearer ${token}`);
    return body === undefined ? req : req.send(body);
  };
  const row = () => prisma.deliverySettings.findUniqueOrThrow({ where: { id: 1 } });

  describe("acesso", () => {
    it("sem token 401, cliente 403 e papel admin forjado 401, nas três rotas, sem mudar nada", async () => {
      const antes = await row();
      const rotas: ["get" | "put" | "post", string, object?][] = [
        ["get", ""],
        ["put", "", ENTRADA],
        ["post", "/simular", { destino: { tipo: "origem" }, subtotalCentavos: 0 }],
      ];

      for (const [method, path, body] of rotas) {
        expect((await call(method, path, null, body)).status).toBe(401);
        expect((await call(method, path, tokens.customer(), body)).status).toBe(403);
        expect((await call(method, path, tokens.tampered(), body)).status).toBe(401);
      }
      expect(await row()).toEqual(antes);
      expect(geocoder.received).toEqual([]);
    });
  });

  describe("GET /admin/entrega", () => {
    it("com o valor inicial do seed: valores, raio em km e a origem em branco", async () => {
      const response = await call("get", "");

      expect(response.status).toBe(200);
      expect(configuracoesDeEntregaDoAdminSchema.parse(response.body)).toEqual({
        origem: null,
        taxaBaseCentavos: 500,
        valorPorKmCentavos: 150,
        raioMaximoKm: 25,
        freteGratisMinimoCentavos: 15_000,
      });
    });
  });

  describe("PUT /admin/entrega", () => {
    it("salva valores, endereço e coordenadas calculadas pela API, e a cotação pública já vê a mudança", async () => {
      const response = await call("put", "", tokens.admin(), ENTRADA);

      expect(response.status).toBe(200);
      expect(configuracoesDeEntregaDoAdminSchema.parse(response.body)).toEqual({
        ...ENTRADA,
        origem: { ...ENTRADA.origem, cep: "57035000" },
      });
      expect(await row()).toMatchObject({
        baseFeeCents: 800,
        perKmFeeCents: 200,
        maxRadiusMeters: 15_000,
        freeShippingMinimumCents: 20_000,
        originLatitude: -9.65,
        originLongitude: -35.74,
        originZip: "57035000",
        originCity: "Maceió",
      });
      expect((await call("get", "")).body.origem.rua).toBe("Rua do Sol");
      const publica = await request(app.getHttpServer()).get("/entrega/configuracao");
      expect(publica.body).toMatchObject({ taxaBaseCentavos: 800, raioMaximoMetros: 15_000 });
    });

    it("ignora coordenadas mandadas no corpo: só os mapas as definem (campo a mais responde 400)", async () => {
      const response = await call("put", "", tokens.admin(), {
        ...ENTRADA,
        latitude: 1,
        longitude: 2,
      });

      expect(response.status).toBe(400);
      expect((await row()).originLatitude).not.toBe(1);
    });

    it("mapas fora do ar: 503 com a mensagem da spec e nada é salvo", async () => {
      const antes = await row();
      geocoder.respondWith("unavailable");

      const response = await call("put", "", tokens.admin(), ENTRADA);

      expect(response.status).toBe(503);
      expect(response.body).toEqual({
        code: "MAPS_UNAVAILABLE",
        message: "Não conseguimos calcular o frete agora. Tente de novo em instantes.",
      });
      expect(await row()).toEqual(antes);
    });

    it("endereço não encontrado: 422 e nada é salvo", async () => {
      const antes = await row();
      geocoder.respondWith(null);

      const response = await call("put", "", tokens.admin(), ENTRADA);

      expect(response.status).toBe(422);
      expect(response.body).toMatchObject({ code: "ADDRESS_NOT_LOCATED" });
      expect(await row()).toEqual(antes);
    });

    it.each([
      ["taxa base negativa", { taxaBaseCentavos: -1 }],
      ["taxa base acima de R$ 100,00", { taxaBaseCentavos: 10_001 }],
      ["valor por km acima de R$ 100,00", { valorPorKmCentavos: 10_001 }],
      ["raio zero", { raioMaximoKm: 0 }],
      ["raio acima de 100 km", { raioMaximoKm: 101 }],
      ["raio quebrado", { raioMaximoKm: 10.5 }],
      ["mínimo do frete grátis acima de R$ 10.000,00", { freteGratisMinimoCentavos: 1_000_001 }],
      ["CEP fora de Alagoas", { origem: { ...ENTRADA.origem, cep: "01310-100" } }],
      ["rua vazia", { origem: { ...ENTRADA.origem, rua: "  " } }],
    ])("%s: 400, nada é salvo e os mapas nem são chamados", async (_nome, troca) => {
      const antes = await row();

      const response = await call("put", "", tokens.admin(), { ...ENTRADA, ...troca });

      expect(response.status).toBe(400);
      expect(await row()).toEqual(antes);
      expect(geocoder.received).toEqual([]);
    });

    it("a 31ª escrita do minuto da mesma conta responde 429", async () => {
      const statuses = [];
      for (let i = 0; i < 31; i++) {
        statuses.push(
          (await call("put", "", tokens.admin(), { ...ENTRADA, raioMaximoKm: 0 })).status,
        );
      }

      expect(statuses.slice(0, 30).every((status) => status === 400)).toBe(true);
      expect(statuses[30]).toBe(429);
    });
  });

  describe("POST /admin/entrega/simular", () => {
    it("endereço e subtotal: distância, frete e área, com as configurações salvas; não grava nada", async () => {
      const antes = await row();

      const response = await call("post", "/simular", tokens.admin(), {
        destino: { tipo: "endereco", ...ENTRADA.origem },
        subtotalCentavos: 9_050,
      });

      expect(response.status).toBe(200);
      // Seed: 500 + 150 × 5,2 = R$ 12,80, arredondado a R$ 13,00.
      expect(simulacaoDeFreteSchema.parse(response.body)).toEqual({
        naArea: true,
        distanciaMetros: 5_200,
        freteCentavos: 1_300,
        gratis: false,
      });
      expect(await row()).toEqual(antes);
      expect(await prisma.address.count()).toBe(0);
    });

    it("a origem como teste, com subtotal no mínimo: Grátis", async () => {
      router.respondWith(0);

      const response = await call("post", "/simular", tokens.admin(), {
        destino: { tipo: "origem" },
        subtotalCentavos: 15_000,
      });

      expect(simulacaoDeFreteSchema.parse(response.body)).toEqual({
        naArea: true,
        distanciaMetros: 0,
        freteCentavos: 0,
        gratis: true,
      });
      expect(geocoder.received).toEqual([]);
    });

    it("fora do raio: naArea falso com a distância", async () => {
      router.respondWith(30_000);

      const response = await call("post", "/simular", tokens.admin(), {
        destino: { tipo: "origem" },
        subtotalCentavos: 0,
      });

      expect(response.body).toEqual({ naArea: false, distanciaMetros: 30_000 });
    });

    it("mapas fora do ar 503, endereço não encontrado 422 e corpo inválido 400", async () => {
      const corpo = { destino: { tipo: "endereco", ...ENTRADA.origem }, subtotalCentavos: 0 };
      geocoder.respondWith("unavailable");
      expect((await call("post", "/simular", tokens.admin(), corpo)).status).toBe(503);
      geocoder.respondWith(null);
      expect((await call("post", "/simular", tokens.admin(), corpo)).status).toBe(422);
      expect(
        (await call("post", "/simular", tokens.admin(), { ...corpo, subtotalCentavos: -1 })).status,
      ).toBe(400);
    });

    it("a 31ª simulação do minuto da mesma conta responde 429", async () => {
      const statuses = [];
      for (let i = 0; i < 31; i++) {
        statuses.push((await call("post", "/simular", tokens.admin(), {})).status);
      }

      expect(statuses[30]).toBe(429);
    });
  });
});
