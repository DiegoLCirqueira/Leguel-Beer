import { categoriaDoAdminSchema, listaDeCategoriasDoAdminSchema } from "@leguele/shared";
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
import { CatalogModule } from "../catalog.module.js";

describe("/admin/categorias (HTTP, banco real)", () => {
  const tokens = createTestTokens();
  let app: INestApplication;
  let prisma: PrismaService;
  let ipa: { id: string };
  let sour: { id: string };

  beforeAll(async () => {
    const verifier = new JwksTokenVerifier("http://jwks.test", tokens.issuer, (() =>
      Promise.resolve(new Response(JSON.stringify(tokens.jwks)))) as typeof fetch);
    const moduleRef = await Test.createTestingModule({
      imports: [CommonModule, PrismaModule, AccountModule, CatalogModule],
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
    await prisma.profile.create({
      data: { id: tokens.adminId, email: "admin@leguele.test", role: "ADMIN" },
    });
    await prisma.profile.create({ data: { id: tokens.customerId, email: "cliente@leguele.test" } });
    ipa = await prisma.category.create({ data: { slug: "ipa", name: "IPAs", order: 1 } });
    sour = await prisma.category.create({ data: { slug: "sour", name: "Sours", order: 2 } });
  });

  afterAll(() => app.close());

  const send = (
    method: "get" | "post" | "patch" | "delete",
    path: string,
    options: { token?: string | null; body?: object } = {},
  ) => {
    const { token = tokens.admin(), body } = options;
    const req = request(app.getHttpServer())[method](path);
    if (token) req.set("Authorization", `Bearer ${token}`);
    return body ? req.send(body) : req;
  };

  const addBeer = (categoryId: string, name: string, active = true) =>
    prisma.beer.create({
      data: {
        slug: name.toLowerCase().replace(/ /g, "-"),
        name,
        style: "American IPA",
        categoryId,
        abv: 5,
        ibu: 30,
        volumeMl: 500,
        priceCents: 2000,
        stock: 10,
        active,
      },
    });

  it("sem token responde 401 e cliente comum 403, em todas as rotas, sem mudar nada", async () => {
    const rotas = [
      ["get", "/admin/categorias"],
      ["post", "/admin/categorias"],
      ["patch", `/admin/categorias/${ipa.id}`],
      ["delete", `/admin/categorias/${ipa.id}`],
    ] as const;

    for (const [method, path] of rotas) {
      expect((await send(method, path, { token: null, body: { nome: "X" } })).status).toBe(401);
      expect(
        (await send(method, path, { token: tokens.customer(), body: { nome: "X" } })).status,
      ).toBe(403);
    }
    expect(await prisma.category.count()).toBe(2);
    expect(await prisma.category.findUnique({ where: { id: ipa.id } })).toMatchObject({
      name: "IPAs",
    });
  });

  it("lista por ordem com o total de cervejas (ativas e inativas) e as ativas", async () => {
    await addBeer(ipa.id, "Maré Alta");
    await addBeer(ipa.id, "Brisa Leve", false);
    await prisma.category.create({ data: { slug: "lager", name: "Lagers", order: 0 } });

    const response = await send("get", "/admin/categorias");

    expect(response.status).toBe(200);
    const { categorias } = listaDeCategoriasDoAdminSchema.parse(response.body);
    expect(categorias.map((c) => [c.slug, c.ordem, c.totalDeCervejas, c.cervejasAtivas])).toEqual([
      ["lager", 0, 0, 0],
      ["ipa", 1, 2, 1],
      ["sour", 2, 0, 0],
    ]);
  });

  it("cria a categoria (201) com o slug do nome e, sem ordem, depois da última", async () => {
    const created = await send("post", "/admin/categorias", {
      body: { nome: "Cervejas Escuras" },
    });

    expect(created.status).toBe(201);
    expect(categoriaDoAdminSchema.parse(created.body)).toMatchObject({
      slug: "cervejas-escuras",
      nome: "Cervejas Escuras",
      ordem: 3,
      totalDeCervejas: 0,
      cervejasAtivas: 0,
    });
    const explicit = await send("post", "/admin/categorias", {
      body: { nome: "Lupuladas", ordem: 0 },
    });
    expect(explicit.body).toMatchObject({ slug: "lupuladas", ordem: 0 });
  });

  it("nome com o mesmo slug de outra categoria ganha -2; nome repetido responde 409 CATEGORY_NAME_TAKEN sem diferenciar maiúsculas", async () => {
    const acento = await send("post", "/admin/categorias", { body: { nome: "Sóur" } });
    const repetido = await send("post", "/admin/categorias", { body: { nome: "ipas" } });
    const iguais = await send("post", "/admin/categorias", { body: { nome: "sours" } });

    expect(acento.status).toBe(201);
    expect(acento.body).toMatchObject({ slug: "sour-2" });
    expect(repetido.status).toBe(409);
    expect(repetido.body).toMatchObject({ code: "CATEGORY_NAME_TAKEN" });
    expect(iguais.status).toBe(409);
    expect(iguais.body).toMatchObject({
      code: "CATEGORY_NAME_TAKEN",
      message: "Já existe uma categoria com este nome.",
    });
    expect(await prisma.category.count()).toBe(3);
  });

  it("corpo inválido responde 400 e não cria nada", async () => {
    const vazio = await send("post", "/admin/categorias", { body: { nome: "  " } });
    const comSlug = await send("post", "/admin/categorias", { body: { nome: "X Y", slug: "z" } });

    expect(vazio.status).toBe(400);
    expect(comSlug.status).toBe(400);
    expect(await prisma.category.count()).toBe(2);
  });

  it("edita nome e ordem e o slug NUNCA muda; o catálogo público segue achando pelo slug", async () => {
    const edited = await send("patch", `/admin/categorias/${ipa.id}`, {
      body: { nome: "India Pale Ales", ordem: 5 },
    });

    expect(edited.status).toBe(200);
    expect(categoriaDoAdminSchema.parse(edited.body)).toMatchObject({
      slug: "ipa",
      nome: "India Pale Ales",
      ordem: 5,
    });
    expect(await prisma.category.findUnique({ where: { id: ipa.id } })).toMatchObject({
      slug: "ipa",
      name: "India Pale Ales",
      order: 5,
    });
    const onlyOrder = await send("patch", `/admin/categorias/${sour.id}`, { body: { ordem: 9 } });
    expect(onlyOrder.body).toMatchObject({ slug: "sour", nome: "Sours", ordem: 9 });
  });

  it("renomear só a caixa do próprio nome é permitido; o nome de outra categoria responde 409", async () => {
    const own = await send("patch", `/admin/categorias/${ipa.id}`, { body: { nome: "ipas" } });
    const other = await send("patch", `/admin/categorias/${ipa.id}`, { body: { nome: "SOURS" } });

    expect(own.status).toBe(200);
    expect(own.body).toMatchObject({ nome: "ipas" });
    expect(other.status).toBe(409);
    expect(other.body).toMatchObject({ code: "CATEGORY_NAME_TAKEN" });
    expect(await prisma.category.findUnique({ where: { id: ipa.id } })).toMatchObject({
      name: "ipas",
    });
  });

  it("edição vazia responde 400; id inexistente 404; id que não é uuid 400", async () => {
    const vazio = await send("patch", `/admin/categorias/${ipa.id}`, { body: {} });
    const inexistente = await send("patch", `/admin/categorias/${crypto.randomUUID()}`, {
      body: { nome: "Nada" },
    });
    const invalido = await send("patch", "/admin/categorias/nao-e-uuid", {
      body: { nome: "Nada" },
    });

    expect(vazio.status).toBe(400);
    expect(inexistente.status).toBe(404);
    expect(invalido.status).toBe(400);
  });

  it("apaga a categoria sem cervejas (204); inexistente responde 404", async () => {
    const deleted = await send("delete", `/admin/categorias/${sour.id}`);
    const again = await send("delete", `/admin/categorias/${sour.id}`);

    expect(deleted.status).toBe(204);
    expect(await prisma.category.findUnique({ where: { id: sour.id } })).toBeNull();
    expect(again.status).toBe(404);
  });

  it("com cervejas, ativas ou inativas, o DELETE responde 409 CATEGORY_HAS_BEERS com a contagem e nada é apagado", async () => {
    await addBeer(ipa.id, "Maré Alta");
    await addBeer(ipa.id, "Brisa Leve", false);
    await addBeer(sour.id, "Cupuaçu Ale", false);

    const two = await send("delete", `/admin/categorias/${ipa.id}`);
    const one = await send("delete", `/admin/categorias/${sour.id}`);

    expect(two.status).toBe(409);
    expect(two.body).toMatchObject({
      code: "CATEGORY_HAS_BEERS",
      message:
        "A categoria IPAs ainda tem 2 cervejas. Passe todas para outra categoria antes de apagar.",
    });
    expect(one.body).toMatchObject({
      message:
        "A categoria Sours ainda tem 1 cerveja. Passe todas para outra categoria antes de apagar.",
    });
    expect(await prisma.category.count()).toBe(2);
    expect(await prisma.beer.count()).toBe(3);
  });

  describe("corrida entre apagar a categoria e gravar uma cerveja nela", () => {
    const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    const BEER = {
      nome: "Maré Alta",
      categoriaSlug: "sour",
      estilo: "Gose",
      precoCentavos: 3_900,
      volumeMl: 500,
      teorAlcoolico: 4.5,
      ibu: 10,
      estoqueInicial: 5,
      destaque: false,
      ativa: true,
    };

    it("a categoria apagada primeiro: o cadastro da cerveja que esperava a linha responde 422 CATEGORY_NOT_FOUND, não 500", async () => {
      let created: request.Test | undefined;
      await prisma.$transaction(
        async (tx) => {
          await tx.$queryRaw`SELECT id FROM categories WHERE id = ${sour.id}::uuid FOR UPDATE`;
          // O cadastro chega com a linha travada e espera por ela.
          created = send("post", "/admin/cervejas", { body: BEER }) as request.Test;
          const pending = created.then((response) => response);
          await pause(400);
          await tx.category.delete({ where: { id: sour.id } });
          void pending;
        },
        { timeout: 20_000 },
      );

      const response = await created;

      expect(response?.status).toBe(422);
      expect(response?.body).toMatchObject({ code: "CATEGORY_NOT_FOUND" });
      expect(await prisma.beer.count()).toBe(0);
    });

    it("a cerveja gravada primeiro: o DELETE que esperava a linha responde 409 CATEGORY_HAS_BEERS e a categoria fica", async () => {
      let deleted: request.Test | undefined;
      await prisma.$transaction(
        async (tx) => {
          await tx.$queryRaw`SELECT id FROM categories WHERE id = ${sour.id}::uuid FOR UPDATE`;
          deleted = send("delete", `/admin/categorias/${sour.id}`) as request.Test;
          void deleted.then((response) => response);
          await pause(400);
          await tx.beer.create({
            data: {
              slug: "mare-alta",
              name: "Maré Alta",
              style: "Gose",
              categoryId: sour.id,
              abv: 4.5,
              ibu: 10,
              volumeMl: 500,
              priceCents: 3900,
              stock: 5,
            },
          });
        },
        { timeout: 20_000 },
      );

      const response = await deleted;

      expect(response?.status).toBe(409);
      expect(response?.body).toMatchObject({ code: "CATEGORY_HAS_BEERS" });
      expect(await prisma.category.findUnique({ where: { id: sour.id } })).not.toBeNull();
    });
  });
});
