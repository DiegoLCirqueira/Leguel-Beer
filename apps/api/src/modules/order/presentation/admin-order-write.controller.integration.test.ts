import { pedidoDoAdminSchema } from "@leguele/shared";
import type { INestApplication } from "@nestjs/common";
import { APP_FILTER, APP_PIPE } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CommonModule } from "../../../common/common.module.js";
import { AllExceptionsFilter } from "../../../common/http/all-exceptions.filter.js";
import { AccountRateLimiter } from "../../../common/http/account-rate-limiter.js";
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

type Status =
  "AWAITING_PAYMENT" | "PAID" | "PREPARING" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED";

describe("POST /admin/pedidos/:id/{iniciar-preparo,saiu-para-entrega,marcar-como-entregue,cancelar} (HTTP, banco real)", () => {
  const tokens = createTestTokens();
  let app: INestApplication;
  let prisma: PrismaService;
  let beerId: string;
  let seq = 0;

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
    seq = 0;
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
          // Os 2 do pedido pago/em andamento já saíram do físico (eram 10).
          stock: 8,
        },
      })
    ).id;
  });

  afterAll(() => app.close());

  async function createOrder(status: Status): Promise<string> {
    seq += 1;
    const createdAt = new Date();
    const expiresAt = new Date(createdAt.getTime() + 30 * 60_000);
    const awaiting = status === "AWAITING_PAYMENT";
    return (
      await prisma.order.create({
        data: {
          number: `#LB${String(seq).padStart(6, "0")}`,
          profileId: tokens.customerId,
          status,
          paymentMethod: "PIX",
          subtotalCents: 6400,
          shippingCents: 0,
          totalCents: 6400,
          createdAt,
          expiresAt,
          customerName: "Ana Souza",
          customerPhone: "82999990000",
          shipZip: "57035000",
          shipStreet: "Rua do Sol",
          shipNumber: "100",
          shipDistrict: "Farol",
          shipCity: "Maceió",
          shipState: "AL",
          reservations: {
            create: {
              beerId,
              quantity: 2,
              expiresAt,
              ...(awaiting ? {} : { consumedAt: new Date() }),
            },
          },
          ...(awaiting ? { pendingDeductions: { create: { beerId, quantity: 2 } } } : {}),
          items: { create: { beerId, name: "Maré Alta", unitPriceCents: 3200, quantity: 2 } },
        },
      })
    ).id;
  }

  const post = (id: string, acao: string, token: string | null = tokens.admin(), body?: object) => {
    const req = request(app.getHttpServer()).post(`/admin/pedidos/${id}/${acao}`);
    if (token) req.set("Authorization", `Bearer ${token}`);
    return body === undefined ? req : req.send(body);
  };
  const stock = async () => (await prisma.beer.findUniqueOrThrow({ where: { id: beerId } })).stock;
  const statusOf = async (id: string) =>
    (await prisma.order.findUniqueOrThrow({ where: { id } })).status;
  const ACOES = ["iniciar-preparo", "saiu-para-entrega", "marcar-como-entregue", "cancelar"];

  it("sem token 401 e cliente comum 403 em todas as ações, sem mudar o pedido", async () => {
    const id = await createOrder("PAID");

    for (const acao of ACOES) {
      const body = acao === "cancelar" ? { motivo: "x" } : undefined;
      expect((await post(id, acao, null, body)).status).toBe(401);
      expect((await post(id, acao, tokens.customer(), body)).status).toBe(403);
    }
    expect(await statusOf(id)).toBe("PAID");
    expect(await prisma.orderStatusHistory.count({ where: { orderId: id } })).toBe(0);
  });

  it("o admin anda com o pedido do pago até o entregue, e cada mudança grava quem e o status anterior", async () => {
    const id = await createOrder("PAID");

    const preparo = await post(id, "iniciar-preparo");
    const saiu = await post(id, "saiu-para-entrega");
    const entregue = await post(id, "marcar-como-entregue");

    expect([preparo.status, saiu.status, entregue.status]).toEqual([200, 200, 200]);
    expect(pedidoDoAdminSchema.parse(preparo.body).status).toBe("em-preparo");
    expect(pedidoDoAdminSchema.parse(saiu.body).status).toBe("saiu-para-entrega");
    expect(pedidoDoAdminSchema.parse(entregue.body).status).toBe("entregue");
    expect(
      await prisma.orderStatusHistory.findMany({
        where: { orderId: id },
        orderBy: { createdAt: "asc" },
      }),
    ).toMatchObject([
      { fromStatus: "PAID", toStatus: "PREPARING", actorId: tokens.adminId },
      { fromStatus: "PREPARING", toStatus: "OUT_FOR_DELIVERY", actorId: tokens.adminId },
      { fromStatus: "OUT_FOR_DELIVERY", toStatus: "DELIVERED", actorId: tokens.adminId },
    ]);
  });

  it("toda transição fora da ordem responde 409 ORDER_STATUS_CONFLICT e não muda nada", async () => {
    const casos: [Status, string][] = [
      ["AWAITING_PAYMENT", "iniciar-preparo"],
      ["PREPARING", "iniciar-preparo"],
      ["CANCELLED", "iniciar-preparo"],
      ["PAID", "saiu-para-entrega"],
      ["DELIVERED", "saiu-para-entrega"],
      ["PAID", "marcar-como-entregue"],
      ["PREPARING", "marcar-como-entregue"],
      ["DELIVERED", "marcar-como-entregue"],
    ];

    for (const [status, acao] of casos) {
      await resetOrders();
      const id = await createOrder(status);

      const response = await post(id, acao);

      expect(response.status, `${status} + ${acao}`).toBe(409);
      expect(response.body).toMatchObject({ code: "ORDER_STATUS_CONFLICT" });
      expect(await statusOf(id)).toBe(status);
      expect(await prisma.orderStatusHistory.count()).toBe(0);
    }
  });

  async function resetOrders() {
    await prisma.orderStatusHistory.deleteMany();
    await prisma.stockReservation.deleteMany();
    await prisma.fridgePendingDeduction.deleteMany();
    await prisma.orderItem.deleteMany();
    await prisma.order.deleteMany();
  }

  it("pedido inexistente 404 e id fora do formato 400, em todas as ações", async () => {
    for (const acao of ACOES) {
      const body = acao === "cancelar" ? { motivo: "x" } : undefined;
      expect((await post(crypto.randomUUID(), acao, tokens.admin(), body)).status).toBe(404);
      expect((await post("nao-e-um-id", acao, tokens.admin(), body)).status).toBe(400);
    }
  });

  describe("cancelar", () => {
    it("pago: cancela com motivo, devolve o estoque e grava o movimento; o motivo só o admin vê", async () => {
      const id = await createOrder("PAID");

      const response = await post(id, "cancelar", tokens.admin(), { motivo: "  Falta de gelo  " });

      expect(response.status).toBe(200);
      expect(pedidoDoAdminSchema.parse(response.body)).toMatchObject({
        status: "cancelado",
        motivoDoCancelamento: "Falta de gelo",
      });
      expect(await stock()).toBe(10);
      expect(await prisma.stockMovement.findMany({ where: { orderId: id } })).toMatchObject([
        { type: "CANCELLATION", quantity: 2, balanceAfter: 10, actorId: tokens.adminId },
      ]);
      const doCliente = await request(app.getHttpServer())
        .get(`/me/pedidos/${id}`)
        .set("Authorization", `Bearer ${tokens.customer()}`);
      expect(doCliente.body.status).toBe("cancelado");
      expect(JSON.stringify(doCliente.body)).not.toContain("Falta de gelo");
    });

    it("aguardando pagamento: libera a reserva e não mexe no estoque físico", async () => {
      const id = await createOrder("AWAITING_PAYMENT");

      const response = await post(id, "cancelar", tokens.admin(), { motivo: "Cliente desistiu" });

      expect(response.status).toBe(200);
      expect(await stock()).toBe(8);
      expect(
        await prisma.stockReservation.count({ where: { orderId: id, releasedAt: { not: null } } }),
      ).toBe(1);
      expect(await prisma.stockMovement.count({ where: { orderId: id } })).toBe(0);
    });

    it("sem motivo, motivo vazio, acima de 120 caracteres ou campo extra: 400 e nada muda", async () => {
      const id = await createOrder("PAID");

      for (const body of [
        undefined,
        {},
        { motivo: "" },
        { motivo: "   " },
        { motivo: "a".repeat(121) },
        { motivo: "x", status: "pago" },
      ]) {
        const response = await post(id, "cancelar", tokens.admin(), body ?? ({} as object));
        expect(response.status).toBe(400);
      }
      expect(await statusOf(id)).toBe("PAID");
      expect(await stock()).toBe(8);
    });

    it("saiu para entrega, entregue e já cancelado: 409 e nada muda; o segundo cancelamento não devolve de novo", async () => {
      for (const status of ["OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"] as const) {
        const id = await createOrder(status);
        const response = await post(id, "cancelar", tokens.admin(), { motivo: "x" });
        expect(response.status).toBe(409);
        expect(response.body).toMatchObject({ code: "ORDER_STATUS_CONFLICT" });
      }
      expect(await stock()).toBe(8);

      const paid = await createOrder("PAID");
      expect((await post(paid, "cancelar", tokens.admin(), { motivo: "a" })).status).toBe(200);
      expect((await post(paid, "cancelar", tokens.admin(), { motivo: "b" })).status).toBe(409);
      expect(await stock()).toBe(10);
      expect(await prisma.stockMovement.count({ where: { orderId: paid } })).toBe(1);
    });
  });

  it("a 31ª ação de escrita do minuto da mesma conta responde 429", async () => {
    const id = crypto.randomUUID();
    const responses = [];
    for (let i = 0; i < 31; i++) responses.push((await post(id, "iniciar-preparo")).status);

    expect(responses.slice(0, 30).every((status) => status === 404)).toBe(true);
    expect(responses[30]).toBe(429);
  });
});
