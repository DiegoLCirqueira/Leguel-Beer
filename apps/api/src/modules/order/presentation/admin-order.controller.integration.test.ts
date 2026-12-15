import { confirmacaoDoPagamentoSchema } from "@leguele/shared";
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
import { DeliveryModule } from "../../delivery/delivery.module.js";
import { FridgeModule } from "../../fridge/fridge.module.js";
import { OrderModule } from "../order.module.js";

describe("POST /admin/pedidos/:id/confirmar-pagamento (HTTP, banco real)", () => {
  const tokens = createTestTokens();
  let app: INestApplication;
  let prisma: PrismaService;
  let beerId: string;
  let orderId: string;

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

  async function createOrder(expiresAt: Date) {
    return (
      await prisma.order.create({
        data: {
          number: "#LB482731",
          profileId: tokens.customerId,
          paymentMethod: "PIX",
          subtotalCents: 6400,
          shippingCents: 0,
          totalCents: 6400,
          expiresAt,
          customerName: "Ana Souza",
          customerPhone: "82999990000",
          shipZip: "57035000",
          shipStreet: "Rua do Sol",
          shipNumber: "100",
          shipDistrict: "Farol",
          shipCity: "Maceió",
          shipState: "AL",
          reservations: { create: { beerId, quantity: 2, expiresAt } },
          pendingDeductions: { create: { beerId, quantity: 2 } },
        },
      })
    ).id;
  }

  beforeEach(async () => {
    await resetDatabase(prisma);
    app.get(AccountRateLimiter, { strict: false }).reset();
    await new PrismaProfileRepository(prisma).ensureRole(
      { id: tokens.adminId, email: "admin@leguele.test" },
      "admin",
    );
    await prisma.profile.create({
      data: { id: tokens.customerId, email: "cliente@leguele.test", nome: "Ana Souza" },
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
          priceCents: 3200,
          stock: 10,
        },
      })
    ).id;
    orderId = await createOrder(new Date(Date.now() + 20 * 60_000));
  });

  afterAll(() => app.close());

  const confirm = (id: string, token: string | null = tokens.admin()) => {
    const req = request(app.getHttpServer()).post(`/admin/pedidos/${id}/confirmar-pagamento`);
    if (token) req.set("Authorization", `Bearer ${token}`);
    return req;
  };

  it("o admin confirma o pagamento: o pedido fica pago e o estoque físico baixa", async () => {
    const response = await confirm(orderId);

    expect(response.status).toBe(200);
    // Sem provedor de e-mail (adaptador de desenvolvimento), o admin recebe o aviso de que não saiu.
    expect(confirmacaoDoPagamentoSchema.parse(response.body)).toEqual({ emailEnviado: false });
    expect((await prisma.order.findUniqueOrThrow({ where: { id: orderId } })).status).toBe("PAID");
    expect((await prisma.beer.findUniqueOrThrow({ where: { id: beerId } })).stock).toBe(8);
    expect(await prisma.orderStatusHistory.findMany({ where: { orderId } })).toMatchObject([
      { toStatus: "PAID", actorId: tokens.adminId },
    ]);
  });

  it("sem token responde 401 e cliente comum responde 403, sem mudar o pedido", async () => {
    const semToken = await confirm(orderId, null);
    const cliente = await confirm(orderId, tokens.customer());

    expect(semToken.status).toBe(401);
    expect(cliente.status).toBe(403);
    expect((await prisma.order.findUniqueOrThrow({ where: { id: orderId } })).status).toBe(
      "AWAITING_PAYMENT",
    );
  });

  it("o segundo toque responde 409 e não baixa o estoque de novo", async () => {
    await confirm(orderId);

    const second = await confirm(orderId);

    expect(second.status).toBe(409);
    expect(second.body).toMatchObject({ code: "PAYMENT_NOT_CONFIRMABLE" });
    expect((await prisma.beer.findUniqueOrThrow({ where: { id: beerId } })).stock).toBe(8);
    expect(await prisma.orderStatusHistory.count({ where: { orderId } })).toBe(1);
  });

  it("pedido vencido responde 409, fica cancelado e libera a reserva", async () => {
    await prisma.order.update({
      where: { id: orderId },
      data: { expiresAt: new Date(Date.now() - 60_000) },
    });

    const response = await confirm(orderId);

    expect(response.status).toBe(409);
    expect(response.body).toMatchObject({ code: "ORDER_EXPIRED" });
    expect((await prisma.order.findUniqueOrThrow({ where: { id: orderId } })).status).toBe(
      "CANCELLED",
    );
    expect(
      await prisma.stockReservation.count({ where: { orderId, releasedAt: { not: null } } }),
    ).toBe(1);
    expect((await prisma.beer.findUniqueOrThrow({ where: { id: beerId } })).stock).toBe(10);
  });

  it("pedido inexistente responde 404 e id fora do formato responde 400, como nas rotas de endereço", async () => {
    const inexistente = await confirm(crypto.randomUUID());
    const malformado = await confirm("nao-e-um-id");

    expect(inexistente.status).toBe(404);
    expect(malformado.status).toBe(400);
  });
  it("confirmar pagamento passa de 30 por minuto por conta: 429 antes de mexer no pedido", async () => {
    const unknown = "0b8f3c1e-5a3d-4f6e-9a7b-1c2d3e4f5a6b";
    for (let i = 0; i < 30; i++) await confirm(unknown);

    const blocked = await confirm(orderId);

    expect(blocked.status).toBe(429);
    expect((await prisma.order.findUniqueOrThrow({ where: { id: orderId } })).status).toBe(
      "AWAITING_PAYMENT",
    );
  });
});
