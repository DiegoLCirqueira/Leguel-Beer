import { exportacaoDeDadosSchema } from "@leguele/shared";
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
import { AccountModule } from "../account.module.js";
import { TOKEN_VERIFIER } from "../account.tokens.js";
import { JwksTokenVerifier } from "../infrastructure/jwks-token-verifier.js";

describe("GET /me/dados (banco real)", () => {
  const tokens = createTestTokens();
  const otherId = crypto.randomUUID();
  let app: INestApplication;
  let prisma: PrismaService;
  let beerId: string;

  beforeAll(async () => {
    const verifier = new JwksTokenVerifier("http://jwks.test", tokens.issuer, (() =>
      Promise.resolve(new Response(JSON.stringify(tokens.jwks)))) as typeof fetch);
    const moduleRef = await Test.createTestingModule({
      imports: [CommonModule, PrismaModule, AccountModule],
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

  afterAll(() => app.close());

  const profile = (id: string, email: string, nome: string) =>
    prisma.profile.create({
      data: {
        id,
        email,
        nome,
        telefone: "82999990000",
        birthDate: new Date("1992-03-15"),
        termsVersion: "2026-12-15",
        privacyVersion: "2026-12-15",
        termsAcceptedAt: new Date("2026-11-01T10:00:00Z"),
      },
    });

  const address = (profileId: string, street: string) =>
    prisma.address.create({
      data: {
        profileId,
        street,
        zip: "57035000",
        number: "100",
        district: "Farol",
        city: "Maceió",
        state: "AL",
        isDefault: true,
        latitude: -9.6,
        longitude: -35.7,
        routeOriginLatitude: -9.6,
        routeOriginLongitude: -35.7,
      },
    });

  const order = (profileId: string, number: string, createdAt: Date, cancelReason: string | null) =>
    prisma.order.create({
      data: {
        number,
        profileId,
        status: cancelReason ? "CANCELLED" : "PAID",
        paymentMethod: "PIX",
        subtotalCents: 4000,
        shippingCents: 1290,
        totalCents: 5290,
        expiresAt: new Date(createdAt.getTime() + 30 * 60_000),
        cancelReason,
        customerName: "Ana Souza",
        customerPhone: "82999990000",
        shipZip: "57035000",
        shipStreet: "Rua do Sol",
        shipNumber: "100",
        shipDistrict: "Farol",
        shipCity: "Maceió",
        shipState: "AL",
        createdAt,
        items: { create: [{ beerId, name: "Maré Alta", unitPriceCents: 2000, quantity: 2 }] },
        statusHistory: {
          create: [{ toStatus: "AWAITING_PAYMENT", createdAt, reason: "motivo interno" }],
        },
      },
    });

  beforeEach(async () => {
    app.get(AccountRateLimiter).reset();
    await resetDatabase(prisma);
    await profile(tokens.customerId, "ana@leguele.test", "Ana Souza");
    await profile(otherId, "bruno@leguele.test", "Bruno Lima");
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
          priceCents: 2000,
          stock: 50,
        },
      })
    ).id;
  });

  const get = (token?: string | null) =>
    request(app.getHttpServer())
      .get("/me/dados")
      .set(token === null ? {} : { Authorization: `Bearer ${token ?? tokens.customer()}` });

  it("sem token responde 401", async () => {
    expect((await get(null)).status).toBe(401);
  });

  it("o cabeçalho de download só vem no 200: 401, 404 (sem perfil) e 429 respondem sem ele", async () => {
    const semToken = await get(null);
    await prisma.profile.delete({ where: { id: tokens.customerId } });
    const semPerfil = await get();
    await profile(tokens.customerId, "ana@leguele.test", "Ana Souza");
    for (let i = 0; i < 5; i += 1) await get();
    const acima = await get();

    expect(semToken.status).toBe(401);
    expect(semPerfil.status).toBe(404);
    expect(acima.status).toBe(429);
    for (const response of [semToken, semPerfil, acima]) {
      expect(response.headers["content-disposition"]).toBeUndefined();
      expect(response.headers["content-type"]).toMatch(/application\/json/);
    }
  });

  it("devolve a cópia como arquivo para baixar, sem cache, no contrato versionado", async () => {
    const response = await get();

    expect(response.status).toBe(200);
    expect(response.headers["content-disposition"]).toBe(
      'attachment; filename="leguele-meus-dados.json"',
    );
    expect(response.headers["cache-control"]).toBe("no-store");
    expect(response.headers["content-type"]).toMatch(/application\/json/);
    const copy = exportacaoDeDadosSchema.parse(response.body);
    expect(copy).toMatchObject({
      versao: 2,
      conta: {
        id: tokens.customerId,
        email: "ana@leguele.test",
        nome: "Ana Souza",
        telefone: "82999990000",
        dataNascimento: "1992-03-15",
        papel: "cliente",
      },
    });
  });

  it("traz endereços, Geladeira e todos os pedidos da conta, do mais recente ao mais antigo, e nada da outra conta", async () => {
    await address(tokens.customerId, "Rua da Ana");
    await address(otherId, "Rua do Bruno");
    const fridge = await prisma.fridge.create({ data: { profileId: tokens.customerId } });
    await prisma.fridgeItem.create({
      data: { fridgeId: fridge.id, beerId, quantity: 3, seenPriceCents: 2000, position: 0 },
    });
    await order(tokens.customerId, "#LB000001", new Date("2026-12-01T10:00:00Z"), null);
    await order(
      tokens.customerId,
      "#LB000002",
      new Date("2026-12-10T10:00:00Z"),
      "falta de estoque",
    );
    await order(otherId, "#LB000003", new Date("2026-12-05T10:00:00Z"), null);

    const response = await get();

    const copy = exportacaoDeDadosSchema.parse(response.body);
    expect(copy.enderecos.map((e) => e.rua)).toEqual(["Rua da Ana"]);
    expect(copy.geladeira.itens).toEqual([{ cervejaId: beerId, nome: "Maré Alta", quantidade: 3 }]);
    expect(copy.pedidos.map((p) => p.numero)).toEqual(["#LB000002", "#LB000001"]);
    expect(copy.pedidos[0]).toMatchObject({
      status: "cancelado",
      itens: [{ nome: "Maré Alta", quantidade: 2, precoCentavos: 2000 }],
      enderecoDeEntrega: { rua: "Rua do Sol" },
    });
    const texto = JSON.stringify(response.body);
    expect(texto).not.toContain("bruno");
    expect(texto).not.toContain("Bruno");
    expect(texto).not.toContain("Rua do Bruno");
    expect(texto).not.toContain("#LB000003");
  });

  it("nunca leva o motivo do cancelamento nem o motivo interno do histórico", async () => {
    await order(
      tokens.customerId,
      "#LB000009",
      new Date("2026-12-10T10:00:00Z"),
      "falta de estoque",
    );

    const response = await get();
    const texto = JSON.stringify(response.body);

    expect(response.status).toBe(200);
    expect(texto).toContain("#LB000009");
    expect(texto).not.toContain("falta de estoque");
    expect(texto).not.toContain("motivo interno");
  });

  it("conta sem endereço, Geladeira nem pedido devolve as listas vazias", async () => {
    const copy = exportacaoDeDadosSchema.parse((await get()).body);

    expect(copy.enderecos).toEqual([]);
    expect(copy.geladeira.itens).toEqual([]);
    expect(copy.pedidos).toEqual([]);
  });

  it("5 por hora por conta: a 6ª responde 429 e a outra conta não é afetada", async () => {
    for (let i = 0; i < 5; i += 1) expect((await get()).status).toBe(200);

    const sixth = await get();
    const other = await get(tokens.admin());

    expect(sixth.status).toBe(429);
    expect(sixth.body).toMatchObject({ code: "TOO_MANY_REQUESTS" });
    expect(other.status).not.toBe(429);
  });

  it("a cópia leva o código e o desconto do pedido com cupom", async () => {
    const created = await order(
      tokens.customerId,
      "#LB000009",
      new Date("2026-12-12T10:00:00Z"),
      null,
    );
    await prisma.order.update({
      where: { id: created.id },
      data: { couponCode: "LEGUELE10", discountCents: 400, totalCents: 4890 },
    });

    const response = await get();

    expect(exportacaoDeDadosSchema.parse(response.body).pedidos[0]).toMatchObject({
      cupom: "LEGUELE10",
      descontoCentavos: 400,
      totalCentavos: 4890,
    });
  });
});
