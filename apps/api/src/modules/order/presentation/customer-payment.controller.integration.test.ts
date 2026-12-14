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

describe("POST /me/pedidos/:id/confirmar-pagamento (HTTP, banco real)", () => {
  const tokens = createTestTokens();
  let app: INestApplication;
  let prisma: PrismaService;
  let beerId: string;
  let orderId: string;
  const outroId = crypto.randomUUID();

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

  async function createOrder(expiresAt: Date, owner = tokens.customerId, number = "#LB482731") {
    return (
      await prisma.order.create({
        data: {
          number,
          profileId: owner,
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
    await prisma.profile.create({
      data: { id: outroId, email: "outro@leguele.test", nome: "Bruno Lima" },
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

  const confirm = (id: string, token: string | null = tokens.customer()) => {
    const req = request(app.getHttpServer()).post(`/me/pedidos/${id}/confirmar-pagamento`);
    if (token) req.set("Authorization", `Bearer ${token}`);
    return req;
  };

  const status = async (id: string) =>
    (await prisma.order.findUniqueOrThrow({ where: { id } })).status;

  it("o cliente confirma o pagamento simulado do próprio pedido: fica pago e o estoque físico baixa", async () => {
    const response = await confirm(orderId);

    expect(response.status).toBe(200);
    // Sem provedor de e-mail (adaptador de desenvolvimento), o aviso é que o e-mail não saiu.
    expect(confirmacaoDoPagamentoSchema.parse(response.body)).toEqual({ emailEnviado: false });
    expect(await status(orderId)).toBe("PAID");
    expect((await prisma.beer.findUniqueOrThrow({ where: { id: beerId } })).stock).toBe(8);
    expect(await prisma.orderStatusHistory.findMany({ where: { orderId } })).toMatchObject([
      { toStatus: "PAID", actorId: tokens.customerId },
    ]);
  });

  it("a resposta não leva dado de cartão nem do pedido, só o aviso do e-mail", async () => {
    const response = await confirm(orderId);

    expect(Object.keys(response.body)).toEqual(["emailEnviado"]);
  });

  it("pedido de outro cliente responde 404, igual a um id inexistente, e não muda nada nele", async () => {
    const alheio = await createOrder(new Date(Date.now() + 20 * 60_000), outroId, "#LB900001");

    const resposta = await confirm(alheio);
    const inexistente = await confirm(crypto.randomUUID());

    expect(resposta.status).toBe(404);
    expect(resposta.body).toEqual(inexistente.body);
    expect(await status(alheio)).toBe("AWAITING_PAYMENT");
    expect((await prisma.beer.findUniqueOrThrow({ where: { id: beerId } })).stock).toBe(10);
    expect(await prisma.orderStatusHistory.count({ where: { orderId: alheio } })).toBe(0);
  });

  it("o pedido de outro cliente vencido não expira pela tentativa de quem não é o dono", async () => {
    const alheio = await createOrder(new Date(Date.now() - 60_000), outroId, "#LB900002");

    expect((await confirm(alheio)).status).toBe(404);
    expect(await status(alheio)).toBe("AWAITING_PAYMENT");
  });

  it("ser admin não dá acesso ao pedido de outro pela rota do cliente", async () => {
    const response = await confirm(orderId, tokens.admin());

    expect(response.status).toBe(404);
    expect(await status(orderId)).toBe("AWAITING_PAYMENT");
  });

  it("sem token responde 401 e id fora do formato responde 400, sem mudar o pedido", async () => {
    expect((await confirm(orderId, null)).status).toBe(401);
    expect((await confirm("nao-e-um-id")).status).toBe(400);
    expect(await status(orderId)).toBe("AWAITING_PAYMENT");
  });

  it("o segundo toque no pedido já pago responde 200 sem novo efeito: sem baixa, sem histórico novo", async () => {
    await confirm(orderId);

    const second = await confirm(orderId);

    expect(second.status).toBe(200);
    expect(confirmacaoDoPagamentoSchema.parse(second.body)).toEqual({ emailEnviado: false });
    expect(await status(orderId)).toBe("PAID");
    expect((await prisma.beer.findUniqueOrThrow({ where: { id: beerId } })).stock).toBe(8);
    expect(await prisma.orderStatusHistory.count({ where: { orderId } })).toBe(1);
  });

  it("dois toques ao mesmo tempo confirmam uma vez só: os dois respondem 200", async () => {
    const [a, b] = await Promise.all([confirm(orderId), confirm(orderId)]);

    expect([a.status, b.status]).toEqual([200, 200]);
    expect((await prisma.beer.findUniqueOrThrow({ where: { id: beerId } })).stock).toBe(8);
    expect(await prisma.orderStatusHistory.count({ where: { orderId } })).toBe(1);
  });

  it.each(["PREPARING", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"] as const)(
    "pedido em %s responde 409 PAYMENT_NOT_CONFIRMABLE e não muda",
    async (outro) => {
      await prisma.order.update({ where: { id: orderId }, data: { status: outro } });

      const response = await confirm(orderId);

      expect(response.status).toBe(409);
      expect(response.body).toMatchObject({ code: "PAYMENT_NOT_CONFIRMABLE" });
      expect(await status(orderId)).toBe(outro);
      expect((await prisma.beer.findUniqueOrThrow({ where: { id: beerId } })).stock).toBe(10);
    },
  );

  it("pedido vencido responde 409 ORDER_EXPIRED, fica cancelado e libera a reserva", async () => {
    await prisma.order.update({
      where: { id: orderId },
      data: { expiresAt: new Date(Date.now() - 60_000) },
    });

    const response = await confirm(orderId);

    expect(response.status).toBe(409);
    expect(response.body).toMatchObject({ code: "ORDER_EXPIRED" });
    expect(await status(orderId)).toBe("CANCELLED");
    expect((await prisma.beer.findUniqueOrThrow({ where: { id: beerId } })).stock).toBe(10);
  });

  it("a 11ª confirmação do minuto da mesma conta responde 429 e não muda o pedido", async () => {
    for (let i = 0; i < 10; i++) expect((await confirm(orderId)).status).toBe(200);
    const historico = await prisma.orderStatusHistory.count({ where: { orderId } });

    const response = await confirm(orderId);

    expect(response.status).toBe(429);
    expect(response.body).toMatchObject({ code: "TOO_MANY_REQUESTS" });
    expect(await prisma.orderStatusHistory.count({ where: { orderId } })).toBe(historico);
  });

  it("a rota do admin segue valendo para qualquer pedido", async () => {
    const response = await request(app.getHttpServer())
      .post(`/admin/pedidos/${orderId}/confirmar-pagamento`)
      .set("Authorization", `Bearer ${tokens.admin()}`);

    expect(response.status).toBe(200);
    expect(await status(orderId)).toBe("PAID");
  });
});
