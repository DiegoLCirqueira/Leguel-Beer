import type { INestApplication } from "@nestjs/common";
import { APP_FILTER, APP_PIPE } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { CommonModule } from "./common/common.module.js";
import { AccountRateLimiter } from "./common/http/account-rate-limiter.js";
import { AllExceptionsFilter } from "./common/http/all-exceptions.filter.js";
import { PROJECT_KEEP_ALIVE } from "./common/keep-alive/project-keep-alive.js";
import { PrismaModule } from "./common/prisma/prisma.module.js";
import { PrismaService } from "./common/prisma/prisma.service.js";
import { resetDatabase } from "./common/testing/database.js";
import { createTestTokens } from "./common/testing/tokens.js";
import { ZodValidationPipe } from "./common/validation/zod-validation.pipe.js";
import { AccountModule } from "./modules/account/account.module.js";
import { TOKEN_VERIFIER } from "./modules/account/account.tokens.js";
import { JwksTokenVerifier } from "./modules/account/infrastructure/jwks-token-verifier.js";
import { CatalogModule } from "./modules/catalog/catalog.module.js";
import { DeliveryModule } from "./modules/delivery/delivery.module.js";
import { GEOCODER, ROUTE_CALCULATOR } from "./modules/delivery/delivery.tokens.js";
import { seedDeliverySettings } from "./modules/delivery/infrastructure/seed-delivery-settings.js";
import { FakeGeocoder, FakeRouteCalculator } from "./modules/delivery/testing/fake-maps.js";
import { FridgeModule } from "./modules/fridge/fridge.module.js";
import { HealthModule } from "./modules/health/health.module.js";
import { OrderModule } from "./modules/order/order.module.js";

/**
 * Teste de carga LEVE e seguro: só localhost (o servidor sobe numa porta livre do 127.0.0.1) e só o
 * banco de teste `leguele_test`; nunca produção. Sem dependência nova: `fetch` em paralelo.
 * 20 clientes ao mesmo tempo leem o catálogo e o /health e criam um pedido da MESMA cerveja (o pior
 * caso para a trava do estoque). O limite por IP (ThrottlerGuard) fica de fora: em produção cada
 * cliente tem o seu IP, e aqui todos viriam do 127.0.0.1. Os tempos saem no console (p50, p95, máx).
 */
const CLIENTES = Number(process.env["CARGA_CLIENTES"] ?? 20);
const RODADAS_DE_LEITURA = 5;
/** Teto folgado: a máquina de CI é lenta; o objetivo é pegar travamento, não medir milissegundos. */
const P95_MAXIMO_MS = 3_000;

const porcentil = (amostras: number[], p: number) => {
  const ordenadas = [...amostras].sort((a, b) => a - b);
  return (
    ordenadas[Math.min(ordenadas.length - 1, Math.ceil((p / 100) * ordenadas.length) - 1)] ?? 0
  );
};

describe("Carga leve na API (localhost, banco de teste)", () => {
  const tokens = createTestTokens();
  let app: INestApplication;
  let prisma: PrismaService;
  let base: string;

  beforeAll(async () => {
    process.env["ADMIN_EMAIL"] = "admin@leguele.test";
    const verifier = new JwksTokenVerifier("http://jwks.test", tokens.issuer, (() =>
      Promise.resolve(new Response(JSON.stringify(tokens.jwks)))) as typeof fetch);
    const moduleRef = await Test.createTestingModule({
      imports: [
        CommonModule,
        PrismaModule,
        AccountModule,
        CatalogModule,
        FridgeModule,
        DeliveryModule,
        OrderModule,
        HealthModule,
      ],
      providers: [
        { provide: APP_FILTER, useClass: AllExceptionsFilter },
        { provide: APP_PIPE, useClass: ZodValidationPipe },
      ],
    })
      .overrideProvider(PROJECT_KEEP_ALIVE)
      .useValue({ ping: async () => undefined })
      .overrideProvider(TOKEN_VERIFIER)
      .useValue(verifier)
      .overrideProvider(GEOCODER)
      .useValue(new FakeGeocoder())
      .overrideProvider(ROUTE_CALCULATOR)
      .useValue(new FakeRouteCalculator())
      .compile();
    app = moduleRef.createNestApplication();
    await app.listen(0, "127.0.0.1");
    base = (await app.getUrl()).replace("[::1]", "127.0.0.1");
    prisma = app.get(PrismaService);
  });

  afterAll(() => app.close());

  async function executar(estoqueInicial: number) {
    await resetDatabase(prisma);
    await prisma.$executeRaw`DELETE FROM auth.users`;
    app.get(AccountRateLimiter, { strict: false }).reset();
    await seedDeliverySettings(prisma);
    const categoria = await prisma.category.create({
      data: { slug: "ipa", name: "IPAs", order: 1 },
    });
    const cerveja = await prisma.beer.create({
      data: {
        slug: "mare-alta",
        name: "Maré Alta",
        style: "American IPA",
        categoryId: categoria.id,
        abv: 5,
        ibu: 30,
        volumeMl: 500,
        priceCents: 3_200,
        stock: estoqueInicial,
      },
    });

    const clientes = Array.from({ length: CLIENTES }, (_, i) => {
      const id = crypto.randomUUID();
      const email = `cliente${i}@leguele.test`;
      return { id, email, token: tokens.custom({ sub: id, email }) };
    });
    for (const c of clientes) {
      await prisma.$executeRaw`INSERT INTO auth.users (id, email, email_confirmed_at) VALUES (${c.id}::uuid, ${c.email}, now())`;
    }

    const tempos: Record<string, number[]> = {};
    const respostas5xx: string[] = [];
    async function chamar(
      rotulo: string,
      metodo: string,
      caminho: string,
      token: string | null,
      corpo?: unknown,
      cabecalhos: Record<string, string> = {},
    ) {
      const inicio = performance.now();
      const resposta = await fetch(`${base}${caminho}`, {
        method: metodo,
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(corpo === undefined ? {} : { "Content-Type": "application/json" }),
          ...cabecalhos,
        },
        body: corpo === undefined ? undefined : JSON.stringify(corpo),
      });
      const json: unknown = await resposta.json().catch(() => null);
      (tempos[rotulo] ??= []).push(performance.now() - inicio);
      if (resposta.status >= 500) respostas5xx.push(`${rotulo} ${resposta.status}`);
      return { status: resposta.status, corpo: json as Record<string, unknown> };
    }

    // Preparo (também em paralelo): perfil, endereço e Geladeira de cada cliente.
    await Promise.all(
      clientes.map(async (c) => {
        const perfil = await chamar("perfil", "POST", "/me/profile", c.token, {
          nome: "Ana Souza",
          dataNascimento: "15/03/1992",
          aceite: true,
        });
        expect(perfil.status).toBe(201);
        const endereco = await chamar("endereço", "POST", "/me/enderecos", c.token, {
          cep: "57035-000",
          rua: "Rua do Sol",
          numero: "100",
          bairro: "Farol",
          cidade: "Maceió",
          uf: "AL",
        });
        expect(endereco.status).toBe(201);
        const geladeira = await chamar("geladeira", "PUT", "/me/geladeira", c.token, {
          itens: [{ cervejaId: cerveja.id, quantidade: 2, precoVistoCentavos: 3_200 }],
        });
        expect(geladeira.status).toBe(200);
        (c as Record<string, unknown>)["enderecoId"] = endereco.corpo["id"];
      }),
    );

    // Leitura: todos juntos, várias rodadas.
    for (let rodada = 0; rodada < RODADAS_DE_LEITURA; rodada++) {
      const leituras = await Promise.all(
        clientes.flatMap((c) => [
          chamar("GET /catalogo", "GET", "/catalogo", null),
          chamar("GET /health", "GET", "/health", null),
          chamar("GET /me/geladeira", "GET", "/me/geladeira", c.token),
        ]),
      );
      expect(leituras.every((r) => r.status === 200)).toBe(true);
    }

    // Criação do pedido: os 20 ao mesmo tempo, cada um com a sua chave.
    const criados = await Promise.all(
      clientes.map(async (c, i) => {
        const enderecoId = (c as Record<string, unknown>)["enderecoId"] as string;
        const frete = await chamar(
          "GET frete",
          "GET",
          `/me/enderecos/${enderecoId}/frete`,
          c.token,
        );
        expect(frete.status).toBe(200);
        return chamar(
          "POST /me/pedidos",
          "POST",
          "/me/pedidos",
          c.token,
          {
            modo: "entrega",
            enderecoId,
            pagamento: { tipo: "pix" },
            totalVistoCentavos: 6_400 + (frete.corpo["freteCentavos"] as number),
          },
          { "Idempotency-Key": `carga-leve-${String(i).padStart(4, "0")}-0123456789` },
        );
      }),
    );

    const relatorio = Object.entries(tempos).map(([rotulo, amostras]) => ({
      rotulo,
      n: amostras.length,
      p50: Math.round(porcentil(amostras, 50)),
      p95: Math.round(porcentil(amostras, 95)),
      max: Math.round(Math.max(...amostras)),
    }));
    console.table(relatorio);

    return { cerveja, criados, relatorio, respostas5xx };
  }

  it("20 clientes simultâneos com estoque de sobra: sem 5xx, um pedido por cliente e a reserva exata", async () => {
    const { cerveja, criados, relatorio, respostas5xx } = await executar(CLIENTES * 2 + 5);

    expect(respostas5xx).toEqual([]);
    expect(criados.map((r) => r.status)).toEqual(Array(CLIENTES).fill(201));
    expect(await prisma.order.count()).toBe(CLIENTES);
    const reservado = await prisma.stockReservation.aggregate({
      where: { beerId: cerveja.id, releasedAt: null },
      _sum: { quantity: true },
    });
    expect(reservado._sum.quantity).toBe(CLIENTES * 2);
    for (const { rotulo, p95 } of relatorio) {
      expect(p95, `p95 de ${rotulo}`).toBeLessThan(P95_MAXIMO_MS);
    }
  }, 60_000);

  it("20 clientes disputando 31 unidades (cada um quer 2): 15 pedidos, 5 recusas 409 e nenhuma reserva além do estoque", async () => {
    const { cerveja, criados, respostas5xx } = await executar(31);

    expect(respostas5xx).toEqual([]);
    expect(criados.filter((r) => r.status === 201)).toHaveLength(15);
    const recusados = criados.filter((r) => r.status !== 201);
    // Quem perde a corrida recebe 409, nunca 5xx: OUT_OF_STOCK, ou TOTAL_CHANGED quando a
    // revalidação da Geladeira já reduziu a quantidade e o total visto deixou de valer.
    expect(recusados).toHaveLength(5);
    for (const r of recusados) {
      expect(r.status).toBe(409);
      expect(["OUT_OF_STOCK", "TOTAL_CHANGED"]).toContain(r.corpo["code"]);
    }
    const reservado = await prisma.stockReservation.aggregate({
      where: { beerId: cerveja.id, releasedAt: null },
      _sum: { quantity: true },
    });
    expect(reservado._sum.quantity).toBe(30);
  }, 60_000);
});
