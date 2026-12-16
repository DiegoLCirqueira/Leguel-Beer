import { pedidoCriadoSchema } from "@leguele/shared";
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
import { GEOCODER, ROUTE_CALCULATOR } from "../../delivery/delivery.tokens.js";
import { seedDeliverySettings } from "../../delivery/infrastructure/seed-delivery-settings.js";
import { FakeGeocoder, FakeRouteCalculator } from "../../delivery/testing/fake-maps.js";
import { FridgeModule } from "../../fridge/fridge.module.js";
import { OrderModule } from "../order.module.js";

/** Sinais de mensagem em inglês ou técnica: nenhuma resposta de erro ao cliente pode trazê-los. */
const INGLES_OU_TECNICO =
  /\b(the|must|should|invalid|failed|required|expected|undefined|null|Error|Exception|prisma|postgres|select|at \S+\.ts)\b/i;

describe("Fluxo do pedido de ponta a ponta na API (HTTP, banco real)", () => {
  const tokens = createTestTokens();
  const geocoder = new FakeGeocoder();
  const router = new FakeRouteCalculator();
  let app: INestApplication;
  let prisma: PrismaService;
  const mensagens: {
    passo: string;
    status: number;
    code?: string;
    message?: string;
    details?: unknown;
  }[] = [];

  beforeAll(async () => {
    process.env["ADMIN_EMAIL"] = "admin@leguele.test";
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
    await resetDatabase(prisma);
    await prisma.$executeRaw`DELETE FROM auth.users`;
    app.get(AccountRateLimiter, { strict: false }).reset();
    geocoder.respondWith({ latitude: -9.66, longitude: -35.74 });
    router.respondWith(5_200);
    await seedDeliverySettings(prisma);
    await new PrismaProfileRepository(prisma).ensureRole(
      { id: tokens.adminId, email: "admin@leguele.test" },
      "admin",
    );
    await prisma.$executeRaw`INSERT INTO auth.users (id, email, email_confirmed_at) VALUES (${tokens.customerId}::uuid, 'cliente@leguele.test', now())`;
    mensagens.length = 0;
  });

  afterAll(() => app.close());

  const api = (metodo: "get" | "post" | "put", caminho: string, token: string | null) => {
    const req = request(app.getHttpServer())[metodo](caminho);
    if (token) req.set("Authorization", `Bearer ${token}`);
    return req;
  };

  /** Guarda o erro para a varredura de mensagens ao fim do teste. */
  function anotar(passo: string, response: request.Response): request.Response {
    if (response.status >= 400) {
      mensagens.push({
        passo,
        status: response.status,
        code: response.body?.code,
        message: response.body?.message,
        details: response.body?.details,
      });
    }
    return response;
  }

  /** Texto técnico do Zod ("Entrada inválida: esperava…") ou em inglês numa mensagem de campo. */
  const TEXTO_TECNICO = /Entrada inválida|esperava|recebeu|undefined|\[object/i;

  function mensagensRuins(): string[] {
    const ruins: string[] = [];
    for (const m of mensagens) {
      const rotulo = `${m.passo} (${m.status} ${m.code})`;
      const frase = m.message ?? "";
      if (!m.code || !frase || INGLES_OU_TECNICO.test(frase) || !/^[A-ZÀ-Ú].*[.!?]$/s.test(frase)) {
        ruins.push(`${rotulo}: ${frase}`);
      }
      const campos = Array.isArray(m.details) ? (m.details as { message?: string }[]) : [];
      for (const campo of campos) {
        if (!campo.message || TEXTO_TECNICO.test(campo.message)) {
          ruins.push(`${rotulo}, campo: ${campo.message}`);
        }
      }
    }
    return ruins;
  }

  it("cadastro, perfil, endereço, Geladeira, frete, pedido, pagamento, meus pedidos e cancelamento", async () => {
    const cliente = tokens.customer();
    const admin = tokens.admin();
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
        stock: 10,
      },
    });

    // Perfil: sem token, sem aceite e com dados válidos.
    anotar("perfil sem token", await api("post", "/me/profile", null).send({}));
    anotar(
      "perfil sem aceite",
      await api("post", "/me/profile", cliente).send({
        nome: "Ana Souza",
        dataNascimento: "15/03/1992",
        aceite: false,
      }),
    );
    const perfil = await api("post", "/me/profile", cliente).send({
      nome: "Ana Souza",
      dataNascimento: "15/03/1992",
      aceite: true,
    });
    expect(perfil.status).toBe(201);

    // Endereço: CEP inválido e válido.
    anotar(
      "endereço com CEP inválido",
      await api("post", "/me/enderecos", cliente).send({
        cep: "123",
        rua: "Rua do Sol",
        numero: "100",
        bairro: "Farol",
        cidade: "Maceió",
        uf: "AL",
      }),
    );
    const endereco = await api("post", "/me/enderecos", cliente).send({
      cep: "57035-000",
      rua: "Rua do Sol",
      numero: "100",
      bairro: "Farol",
      cidade: "Maceió",
      uf: "AL",
    });
    expect(endereco.status).toBe(201);
    const enderecoId = endereco.body.id as string;

    // Pedido com a Geladeira vazia: erro em português, nada criado.
    const chave = "chave-do-fluxo-completo-0001";
    const criar = (key: string | null, total: number) => {
      const req = api("post", "/me/pedidos", cliente);
      if (key) req.set("Idempotency-Key", key);
      return req.send({
        modo: "entrega",
        enderecoId,
        pagamento: { tipo: "pix" },
        totalVistoCentavos: total,
      });
    };
    anotar("pedido com a Geladeira vazia", await criar(chave, 3_200));

    // Geladeira da conta e cotação do frete.
    const geladeira = await api("put", "/me/geladeira", cliente).send({
      itens: [{ cervejaId: cerveja.id, quantidade: 2, precoVistoCentavos: 3_200 }],
    });
    expect(geladeira.status).toBe(200);
    const frete = await api("get", `/me/enderecos/${enderecoId}/frete`, cliente);
    expect(frete.status).toBe(200);
    anotar(
      "frete de endereço inexistente",
      await api("get", `/me/enderecos/${crypto.randomUUID()}/frete`, cliente),
    );
    anotar("frete com id inválido", await api("get", "/me/enderecos/nao-e-uuid/frete", cliente));

    // Criação: total errado (409), depois o certo (201).
    anotar("pedido com total desatualizado", await criar("chave-do-fluxo-completo-0002", 1));
    const criado = await criar(chave, 6_400 + frete.body.freteCentavos);
    expect(criado.status).toBe(201);
    const pedido = pedidoCriadoSchema.parse(criado.body);
    expect(pedido.status).toBe("aguardando-pagamento");

    // Meus pedidos: o pedido aparece, e o de outra conta não.
    const lista = await api("get", "/me/pedidos", cliente);
    expect(lista.status).toBe(200);
    expect(JSON.stringify(lista.body)).toContain(pedido.id);
    const detalhe = await api("get", `/me/pedidos/${pedido.id}`, cliente);
    expect(detalhe.status).toBe(200);
    anotar("pedido de outra conta", await api("get", `/me/pedidos/${pedido.id}`, admin));
    anotar("pedido inexistente", await api("get", `/me/pedidos/${crypto.randomUUID()}`, cliente));
    anotar("pedido com id inválido", await api("get", "/me/pedidos/nao-e-uuid", cliente));

    // Pagamento: o cliente confirma o simulado; o estoque físico baixa e o pedido fica pago.
    const pago = await api("post", `/me/pedidos/${pedido.id}/confirmar-pagamento`, cliente);
    expect(pago.status).toBe(200);
    expect((await prisma.beer.findUniqueOrThrow({ where: { id: cerveja.id } })).stock).toBe(8);
    // Confirmar de novo (duplo clique no "Já paguei") não é erro nem baixa o estoque duas vezes.
    const denovo = anotar(
      "confirmar de novo um pedido já pago",
      await api("post", `/me/pedidos/${pedido.id}/confirmar-pagamento`, cliente),
    );
    expect(denovo.status).toBe(200);
    expect((await prisma.beer.findUniqueOrThrow({ where: { id: cerveja.id } })).stock).toBe(8);

    // Cancelamento pelo admin: cliente comum é recusado; o admin cancela, e o estoque volta uma vez.
    anotar(
      "cancelar sendo cliente",
      await api("post", `/admin/pedidos/${pedido.id}/cancelar`, cliente).send({ motivo: "x" }),
    );
    anotar(
      "cancelar sem motivo",
      await api("post", `/admin/pedidos/${pedido.id}/cancelar`, admin).send({}),
    );
    const cancelado = await api("post", `/admin/pedidos/${pedido.id}/cancelar`, admin).send({
      motivo: "cliente desistiu",
    });
    expect(cancelado.status).toBe(200);
    expect((await prisma.beer.findUniqueOrThrow({ where: { id: cerveja.id } })).stock).toBe(10);
    anotar(
      "cancelar de novo",
      await api("post", `/admin/pedidos/${pedido.id}/cancelar`, admin).send({
        motivo: "outra vez",
      }),
    );
    const final = await api("get", `/me/pedidos/${pedido.id}`, cliente);
    expect(JSON.stringify(final.body)).toContain("cancelado");

    expect(mensagensRuins()).toEqual([]);
  });
});
