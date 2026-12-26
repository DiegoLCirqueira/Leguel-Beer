import type { INestApplication } from "@nestjs/common";
import { APP_FILTER, APP_PIPE } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CommonModule } from "../../../common/common.module.js";
import { AllExceptionsFilter } from "../../../common/http/all-exceptions.filter.js";
import { PROJECT_KEEP_ALIVE } from "../../../common/keep-alive/project-keep-alive.js";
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
import { CRON_SECRET } from "../order.tokens.js";

const SECRET = "segredo-do-cron-de-teste-0001";

describe("GET /cron/expirar-pedidos (HTTP, banco real)", () => {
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
      .overrideProvider(CRON_SECRET)
      .useValue(SECRET)
      // Hermético: sem fetch real ao Supabase local, mesmo com SUPABASE_URL e a chave no ambiente.
      .overrideProvider(PROJECT_KEEP_ALIVE)
      .useValue({ ping: async () => undefined })
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
  });

  async function createOrder(number: string, expiresAt: Date) {
    return (
      await prisma.order.create({
        data: {
          number,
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
  });

  afterAll(() => app.close());

  const sweep = (authorization?: string) => {
    const req = request(app.getHttpServer()).get("/cron/expirar-pedidos");
    if (authorization) req.set("Authorization", authorization);
    return req;
  };

  it("com o segredo do cron, cancela só os pedidos vencidos e libera as reservas", async () => {
    const due = await createOrder("#LB000001", new Date(Date.now() - 60_000));
    const open = await createOrder("#LB000002", new Date(Date.now() + 20 * 60_000));

    const response = await sweep(`Bearer ${SECRET}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ expirados: 1, falhas: 0 });
    expect((await prisma.order.findUniqueOrThrow({ where: { id: due } })).status).toBe("CANCELLED");
    expect((await prisma.order.findUniqueOrThrow({ where: { id: open } })).status).toBe(
      "AWAITING_PAYMENT",
    );
    expect(
      await prisma.stockReservation.count({ where: { orderId: due, releasedAt: { not: null } } }),
    ).toBe(1);
  });

  it("sem o segredo ou com o segredo errado responde 401 e não expira nada", async () => {
    const due = await createOrder("#LB000001", new Date(Date.now() - 60_000));

    const semSegredo = await sweep();
    const errado = await sweep("Bearer outro-segredo-de-teste-0002");
    const outroEsquema = await sweep(`Basic ${SECRET}`);

    expect([semSegredo.status, errado.status, outroEsquema.status]).toEqual([401, 401, 401]);
    expect((await prisma.order.findUniqueOrThrow({ where: { id: due } })).status).toBe(
      "AWAITING_PAYMENT",
    );
  });

  it("pedido pago no limite (validade já passada) não é cancelado: reserva consumida e estoque baixado ficam", async () => {
    const paid = await createOrder("#LB000003", new Date(Date.now() - 1_000));
    await prisma.order.update({ where: { id: paid }, data: { status: "PAID" } });
    await prisma.stockReservation.updateMany({
      where: { orderId: paid },
      data: { consumedAt: new Date() },
    });
    await prisma.beer.update({ where: { id: beerId }, data: { stock: 8 } });

    const response = await sweep(`Bearer ${SECRET}`);

    expect(response.body).toEqual({ expirados: 0, falhas: 0 });
    expect(await prisma.order.findUniqueOrThrow({ where: { id: paid } })).toMatchObject({
      status: "PAID",
      cancelReason: null,
    });
    expect(
      await prisma.stockReservation.count({ where: { orderId: paid, releasedAt: null } }),
    ).toBe(1);
    expect((await prisma.beer.findUniqueOrThrow({ where: { id: beerId } })).stock).toBe(8);
    expect(await prisma.orderStatusHistory.count({ where: { orderId: paid } })).toBe(0);
  });

  it("dois disparos seguidos devolvem a reserva uma vez só: sem segunda baixa, sem movimento e a data da liberação não muda", async () => {
    const due = await createOrder("#LB000004", new Date(Date.now() - 60_000));

    await sweep(`Bearer ${SECRET}`);
    const first = await prisma.stockReservation.findFirstOrThrow({ where: { orderId: due } });
    const second = await sweep(`Bearer ${SECRET}`);

    expect(second.body).toEqual({ expirados: 0, falhas: 0 });
    const again = await prisma.stockReservation.findFirstOrThrow({ where: { orderId: due } });
    expect(again.releasedAt).not.toBeNull();
    expect(again.releasedAt).toEqual(first.releasedAt);
    expect((await prisma.beer.findUniqueOrThrow({ where: { id: beerId } })).stock).toBe(10);
    expect(await prisma.stockMovement.count({ where: { orderId: due } })).toBe(0);
    expect(await prisma.orderStatusHistory.count({ where: { orderId: due } })).toBe(1);
  });
  it("dois disparos simultâneos expiram cada pedido uma vez só: uma baixa de reserva e um histórico por pedido, sem erro", async () => {
    // Muitos pedidos para a janela da corrida ser larga: com poucos, os disparos quase nunca se cruzam.
    const QUANTOS = 18;
    const vencidos = await Promise.all(
      Array.from({ length: QUANTOS }, (_, i) =>
        createOrder(
          `#LB0001${String(i).padStart(2, "0")}`,
          new Date(Date.now() - (i + 1) * 60_000),
        ),
      ),
    );

    const respostas = await Promise.all([sweep(`Bearer ${SECRET}`), sweep(`Bearer ${SECRET}`)]);

    expect(respostas.map((r) => r.status)).toEqual([200, 200]);
    expect(respostas.reduce((total, r) => total + r.body.expirados, 0)).toBe(QUANTOS);
    expect(respostas.reduce((total, r) => total + r.body.falhas, 0)).toBe(0);
    for (const orderId of vencidos) {
      expect(await prisma.orderStatusHistory.count({ where: { orderId } })).toBe(1);
      expect(
        await prisma.stockReservation.count({ where: { orderId, releasedAt: { not: null } } }),
      ).toBe(1);
    }
    expect((await prisma.beer.findUniqueOrThrow({ where: { id: beerId } })).stock).toBe(10);
  });
});
