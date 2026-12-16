import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AppModule } from "../../app.module.js";
import { setupApp } from "../../setup-app.js";

interface Operacao {
  security?: unknown[];
  requestBody?: unknown;
  parameters?: { in: string }[];
  responses: Record<string, { content?: Record<string, { example?: { code: string } }> }>;
}

/** O contrato que o Swagger publica tem de bater com o que a API faz de fato (README, "Erros"). */
describe("Swagger: códigos de erro documentados em todo endpoint, com exemplo", () => {
  let app: INestApplication;
  let operacoes: { rota: string; op: Operacao }[];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    setupApp(app, { webOrigin: "http://localhost:3000" });
    await app.init();
    const { body } = await request(app.getHttpServer()).get("/docs-json");
    operacoes = Object.entries(body.paths as Record<string, Record<string, Operacao>>).flatMap(
      ([caminho, metodos]) =>
        Object.entries(metodos).map(([metodo, op]) => ({
          rota: `${metodo.toUpperCase()} ${caminho}`,
          op,
        })),
    );
  });

  afterAll(() => app.close());

  const faltando = (precisa: (o: Operacao, rota: string) => boolean, codigo: string) =>
    operacoes
      .filter(({ op, rota }) => precisa(op, rota) && !op.responses[codigo])
      .map(({ rota }) => rota);

  it("há endpoints no documento", () => {
    expect(operacoes.length).toBeGreaterThan(40);
  });

  it("todo endpoint documenta 429 e 500", () => {
    expect(faltando(() => true, "429")).toEqual([]);
    expect(faltando(() => true, "500")).toEqual([]);
  });

  it("endpoint com token documenta 401; rota de admin documenta 403", () => {
    expect(faltando((o) => (o.security?.length ?? 0) > 0, "401")).toEqual([]);
    expect(faltando((_o, rota) => rota.includes(" /admin/"), "403")).toEqual([]);
  });

  it("endpoint com corpo, parâmetro de rota ou de consulta documenta 400; com corpo, 413", () => {
    const recebeEntrada = (o: Operacao) =>
      Boolean(o.requestBody) || (o.parameters?.length ?? 0) > 0;
    expect(faltando(recebeEntrada, "400")).toEqual([]);
    expect(faltando((o) => Boolean(o.requestBody), "413")).toEqual([]);
  });

  it("endpoint com id na rota documenta 404", () => {
    expect(faltando((_o, rota) => rota.includes("{"), "404")).toEqual([]);
  });

  it("os erros documentados trazem exemplo no formato {code, message}", () => {
    const semExemplo = operacoes.flatMap(({ rota, op }) =>
      Object.entries(op.responses)
        .filter(([status]) => ["400", "401", "403", "404", "413", "429", "500"].includes(status))
        .filter(([, r]) => !r.content?.["application/json"]?.example?.code)
        .map(([status]) => `${rota} ${status}`),
    );
    expect(semExemplo).toEqual([]);
  });
});
