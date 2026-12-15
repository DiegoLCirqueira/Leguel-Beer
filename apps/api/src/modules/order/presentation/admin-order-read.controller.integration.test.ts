import {
  filaDePedidosDoAdminSchema,
  pedidoDoAdminSchema,
  pedidoDoClienteSchema,
} from "@leguele/shared";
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
import { PrismaProfileRepository } from "../../account/infrastructure/prisma-profile-repository.js";
import { DeliveryModule } from "../../delivery/delivery.module.js";
import { FridgeModule } from "../../fridge/fridge.module.js";
import { OrderModule } from "../order.module.js";

describe("GET /admin/pedidos e /admin/pedidos/:id (HTTP, banco real)", () => {
  const tokens = createTestTokens();
  let app: INestApplication;
  let prisma: PrismaService;
  let beerId: string;
  let otherCustomerId: string;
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
    seq = 0;
    await new PrismaProfileRepository(prisma).ensureRole(
      { id: tokens.adminId, email: "admin@leguele.test" },
      "admin",
    );
    await prisma.profile.create({
      data: { id: tokens.customerId, email: "cliente@leguele.test", nome: "Ana Souza" },
    });
    otherCustomerId = (
      await prisma.profile.create({
        data: { id: crypto.randomUUID(), email: "bruno@leguele.test", nome: "Bruno Lima" },
      })
    ).id;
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

  async function createOrder(
    profileId: string,
    createdAt: Date,
    extra: { status?: "PAID" | "AWAITING_PAYMENT" | "CANCELLED"; name?: string } = {},
  ) {
    seq += 1;
    return prisma.order.create({
      data: {
        number: `#LB${String(seq).padStart(6, "0")}`,
        profileId,
        status: extra.status ?? "PAID",
        paymentMethod: "PIX",
        subtotalCents: 6400,
        shippingCents: 0,
        totalCents: 6400,
        expiresAt: new Date(createdAt.getTime() + 30 * 60_000),
        cancelReason: extra.status === "CANCELLED" ? "Cliente desistiu" : null,
        customerName: extra.name ?? "Ana Souza",
        customerPhone: "82999990000",
        shipZip: "57035000",
        shipStreet: "Rua do Sol",
        shipNumber: "100",
        shipDistrict: "Farol",
        shipCity: "Maceió",
        shipState: "AL",
        createdAt,
        items: { create: { beerId, name: "Maré Alta", unitPriceCents: 3200, quantity: 2 } },
      },
    });
  }

  const get = (path: string, token: string | null = tokens.admin()) => {
    const req = request(app.getHttpServer()).get(path);
    if (token) req.set("Authorization", `Bearer ${token}`);
    return req;
  };
  const min = (n: number) => new Date(Date.UTC(2026, 11, 1, 14, n));

  describe("acesso", () => {
    it("sem token 401, cliente comum 403 e token com papel admin forjado 403, sem dado no corpo", async () => {
      const order = await createOrder(tokens.customerId, min(0));
      const forged = tokens.tampered();

      for (const path of ["/admin/pedidos", `/admin/pedidos/${order.id}`]) {
        const semToken = await get(path, null);
        const cliente = await get(path, tokens.customer());
        const forjado = await get(path, forged);

        expect(semToken.status).toBe(401);
        expect(cliente.status).toBe(403);
        expect(forjado.status).toBe(401);
        for (const response of [semToken, cliente, forjado]) {
          expect(JSON.stringify(response.body)).not.toMatch(/Ana|8299999|Rua do Sol|#LB/);
        }
      }
    });
  });

  describe("GET /admin/pedidos", () => {
    it("o admin lê pedidos de clientes diferentes, do mais recente ao mais antigo, sem dado pessoal", async () => {
      const a = await createOrder(tokens.customerId, min(0));
      const b = await createOrder(otherCustomerId, min(1), { name: "Bruno Lima" });

      const response = await get("/admin/pedidos");

      expect(response.status).toBe(200);
      const fila = filaDePedidosDoAdminSchema.parse(response.body);
      expect(fila.pedidos.map((pedido) => pedido.id)).toEqual([b.id, a.id]);
      expect(fila.pedidos[0]).toEqual({
        id: b.id,
        numero: b.number,
        status: "pago",
        criadoEm: min(1).toISOString(),
        totalCentavos: 6400,
        bairro: "Farol",
      });
      expect(fila.proximoCursor).toBeNull();
      expect(JSON.stringify(response.body)).not.toMatch(/Ana|Bruno|8299999|Rua do Sol|57035/);
    });

    it("filtra por status e recusa status fora dos seis com 400", async () => {
      await createOrder(tokens.customerId, min(0));
      const awaiting = await createOrder(otherCustomerId, min(1), { status: "AWAITING_PAYMENT" });

      const filtered = await get("/admin/pedidos?status=aguardando-pagamento");
      const invalid = await get("/admin/pedidos?status=qualquer");

      expect(filtered.body.pedidos.map((pedido: { id: string }) => pedido.id)).toEqual([
        awaiting.id,
      ]);
      expect(invalid.status).toBe(400);
    });

    it("pagina por cursor sem repetir pedido e recusa cursor inventado com 400", async () => {
      const ids = [];
      for (let i = 0; i < 3; i++) ids.push((await createOrder(tokens.customerId, min(i))).id);

      const first = await get("/admin/pedidos?limite=2");
      const second = await get(
        `/admin/pedidos?limite=2&cursor=${encodeURIComponent(first.body.proximoCursor)}`,
      );
      const bad = await get("/admin/pedidos?cursor=bm9wZQ");

      expect(first.body.pedidos.map((pedido: { id: string }) => pedido.id)).toEqual([
        ids[2],
        ids[1],
      ]);
      expect(second.body.pedidos.map((pedido: { id: string }) => pedido.id)).toEqual([ids[0]]);
      expect(second.body.proximoCursor).toBeNull();
      expect(bad.status).toBe(400);
    });
  });

  describe("GET /admin/pedidos/:id", () => {
    it("o admin lê o pedido de qualquer cliente com cliente mínimo, endereço, itens e motivo", async () => {
      const order = await createOrder(otherCustomerId, min(0), {
        status: "CANCELLED",
        name: "Bruno Lima",
      });

      const response = await get(`/admin/pedidos/${order.id}`);

      expect(response.status).toBe(200);
      const pedido = pedidoDoAdminSchema.parse(response.body);
      expect(pedido).toMatchObject({
        id: order.id,
        status: "cancelado",
        cliente: { nome: "Bruno Lima", telefone: "82999990000" },
        motivoDoCancelamento: "Cliente desistiu",
        enderecoDeEntrega: { rua: "Rua do Sol", bairro: "Farol", uf: "AL" },
        itens: [{ nome: "Maré Alta", quantidade: 2 }],
      });
    });

    it("o contrato do cliente continua sem o motivo do cancelamento nem o cliente", async () => {
      const order = await createOrder(tokens.customerId, min(0), { status: "CANCELLED" });

      const response = await request(app.getHttpServer())
        .get(`/me/pedidos/${order.id}`)
        .set("Authorization", `Bearer ${tokens.customer()}`);

      expect(response.status).toBe(200);
      pedidoDoClienteSchema.parse(response.body);
      expect(JSON.stringify(response.body)).not.toMatch(/Cliente desistiu|motivo/);
    });

    it("inexistente 404 e id fora do formato 400", async () => {
      expect((await get(`/admin/pedidos/${crypto.randomUUID()}`)).status).toBe(404);
      expect((await get("/admin/pedidos/nao-e-um-id")).status).toBe(400);
    });
  });
});
