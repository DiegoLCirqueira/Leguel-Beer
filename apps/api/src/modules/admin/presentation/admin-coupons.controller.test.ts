import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { AppModule } from "../../../app.module.js";
import { PrismaService } from "../../../common/prisma/prisma.service.js";
import { PROFILE_REPOSITORY, TOKEN_VERIFIER } from "../../account/account.tokens.js";

let app: INestApplication;
const coupon = { createManyAndReturn: vi.fn(), findMany: vi.fn().mockResolvedValue([]) };
const id = "5dc253c9-db17-4b87-9aaf-89013325a0b0";
const row = {
  id,
  code: "VERAO15",
  type: "PERCENT",
  value: 15,
  validUntil: new Date("2099-02-28"),
  minSubtotalCents: null,
  maxUses: null,
  usedCount: 0,
  active: true,
};
const input = { codigo: " verao15 ", tipo: "percentual", valor: 15, validoAte: "2099-02-28" };
const path = "/admin/cupons";

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue({ coupon })
    .overrideProvider(TOKEN_VERIFIER)
    .useValue({ verify: async (token: string) => ({ id: token, email: "test@example.test" }) })
    .overrideProvider(PROFILE_REPOSITORY)
    .useValue({ findRole: async (user: string) => user.split("-")[0] })
    .compile();
  app = moduleRef.createNestApplication();
  await app.init();
});
afterAll(async () => app.close());

it("só admin cria, o servidor controla os usos e aponta duplicidade após normalizar", async () => {
  const post = (role = "admin") =>
    request(app.getHttpServer()).post(path).auth(role, { type: "bearer" });
  await post("customer").send(input).expect(403);
  await post()
    .send({ ...input, usos: 1 })
    .expect(400);
  await post()
    .send({ ...input, tipo: "fixo", minimoCentavos: 15 })
    .expect(400);
  expect(coupon.createManyAndReturn).not.toHaveBeenCalled();
  coupon.createManyAndReturn.mockResolvedValueOnce([row]).mockResolvedValueOnce([]);
  const created = await post().send(input).expect(201);
  expect(created.body).toEqual({
    ...input,
    id,
    codigo: "VERAO15",
    ativo: true,
    usos: 0,
    minimoCentavos: null,
    limiteDeUsos: null,
    situacao: "ativo",
  });
  expect(coupon.createManyAndReturn).toHaveBeenCalledWith({
    data: {
      code: "VERAO15",
      type: "PERCENT",
      value: 15,
      validUntil: row.validUntil,
      minSubtotalCents: null,
      maxUses: null,
    },
    skipDuplicates: true,
  });
  const duplicate = await post().send(input).expect(400);
  expect(duplicate.body.details).toEqual([{ field: "codigo", message: "Código já em uso." }]);
});

it("limita criar e ativar juntos a 30 por conta por minuto, sem limitar a leitura", async () => {
  const server = app.getHttpServer();
  const post = (account: string) =>
    request(server).post(path).auth(account, { type: "bearer" }).send({});
  for (let attempt = 0; attempt < 30; attempt += 1) {
    await post("admin-limit").expect(400);
  }

  await post("admin-limit").expect(429);
  await request(server)
    .patch(`${path}/${id}/ativacao`)
    .auth("admin-limit", { type: "bearer" })
    .send({ ativo: false })
    .expect(429);
  await post("admin-other").expect(400);
  await request(server).get(path).auth("admin-limit", { type: "bearer" }).expect(200);
});
