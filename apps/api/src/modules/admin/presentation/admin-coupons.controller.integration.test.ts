import { adminCouponSchema } from "@leguele/shared";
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
import { AdminModule } from "../admin.module.js";

describe("/admin/cupons (HTTP, banco real)", () => {
  const tokens = createTestTokens();
  let app: INestApplication;
  let prisma: PrismaService;

  const input = { codigo: "VERAO15", tipo: "percentual", valor: 15, validoAte: "2099-02-28" };
  const asAdmin = () => ({ Authorization: `Bearer ${tokens.admin()}` });
  const create = (body: object = input) =>
    request(app.getHttpServer()).post("/admin/cupons").set(asAdmin()).send(body);
  const list = () => request(app.getHttpServer()).get("/admin/cupons").set(asAdmin());
  const setActive = (id: string, body: object) =>
    request(app.getHttpServer()).patch(`/admin/cupons/${id}/ativacao`).set(asAdmin()).send(body);

  beforeAll(async () => {
    const verifier = new JwksTokenVerifier("http://jwks.test", tokens.issuer, (() =>
      Promise.resolve(new Response(JSON.stringify(tokens.jwks)))) as typeof fetch);
    const moduleRef = await Test.createTestingModule({
      imports: [CommonModule, PrismaModule, AccountModule, AdminModule],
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
  });

  afterAll(() => app.close());

  it("sem token responde 401 e cliente comum 403, sem gravar", async () => {
    expect((await request(app.getHttpServer()).get("/admin/cupons")).status).toBe(401);
    const customer = await request(app.getHttpServer())
      .post("/admin/cupons")
      .set("Authorization", `Bearer ${tokens.customer()}`)
      .send(input);
    expect(customer.status).toBe(403);
    expect(await prisma.coupon.count()).toBe(0);
  });

  it("cria ativo e sem usos, e a lista traz o mais novo primeiro", async () => {
    const first = await create();
    expect(first.status).toBe(201);
    expect(adminCouponSchema.parse(first.body)).toMatchObject({
      codigo: "VERAO15",
      validoAte: "2099-02-28",
      ativo: true,
      usos: 0,
      situacao: "ativo",
    });
    await create({
      codigo: "FIXO5",
      tipo: "fixo",
      valor: 500,
      validoAte: "2099-02-28",
      minimoCentavos: 501,
      limiteDeUsos: 3,
    }).expect(201);

    const response = await list().expect(200);

    const coupons = adminCouponSchema.array().parse(response.body);
    expect(coupons.map((coupon) => coupon.codigo)).toEqual(["FIXO5", "VERAO15"]);
    expect(coupons[0]).toMatchObject({ tipo: "fixo", minimoCentavos: 501, limiteDeUsos: 3 });
  });

  it("duas criações simultâneas do mesmo código: uma grava, a outra vê o campo em uso", async () => {
    const responses = await Promise.all([create(), create({ ...input, codigo: " verao15 " })]);

    expect(responses.map((response) => response.status).sort()).toEqual([201, 400]);
    const refused = responses.find((response) => response.status === 400);
    expect(refused?.body.details).toEqual([{ field: "codigo", message: "Código já em uso." }]);
    expect(await prisma.coupon.count()).toBe(1);
  });

  it("desativa e reativa o cupom, gravando no banco", async () => {
    const { body } = await create().expect(201);

    const off = await setActive(body.id, { ativo: false }).expect(200);
    expect(off.body).toMatchObject({ ativo: false, situacao: "desativado" });
    expect((await prisma.coupon.findUnique({ where: { id: body.id } }))?.active).toBe(false);

    const on = await setActive(body.id, { ativo: true }).expect(200);
    expect(on.body).toMatchObject({ ativo: true, situacao: "ativo" });
  });

  it("cupom inexistente responde 404 e campo extra na ativação, 400", async () => {
    await setActive("00000000-0000-4000-8000-000000000000", { ativo: false }).expect(404);
    const { body } = await create().expect(201);

    await setActive(body.id, { ativo: false, usos: 9 }).expect(400);

    expect((await prisma.coupon.findUnique({ where: { id: body.id } }))?.active).toBe(true);
  });

  it("id que não é UUID na ativação responde 400, não erro interno", async () => {
    await setActive("nao-e-uuid", { ativo: false }).expect(400);
  });
});
