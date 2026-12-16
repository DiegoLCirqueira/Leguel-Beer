import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AppModule } from "../../app.module.js";
import { setupApp } from "../../setup-app.js";

/**
 * O leitor de corpo do Express roda antes dos middlewares do Nest: sem tratamento, o 400 de JSON
 * quebrado e o 413 saíam sem `x-request-id`. Aqui a API sobe como em produção (`setupApp`).
 */
describe("x-request-id em erros do leitor de corpo (400 de JSON quebrado e 413)", () => {
  let app: INestApplication;
  let linhas: string[] = [];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    setupApp(app, { webOrigin: "http://localhost:3000" });
    await app.init();
  });

  beforeEach(() => {
    linhas = [];
    const registrar = (trecho: unknown) => {
      linhas.push(String(trecho));
      return true;
    };
    vi.spyOn(process.stdout, "write").mockImplementation(registrar);
    vi.spyOn(process.stderr, "write").mockImplementation(registrar);
  });

  afterEach(() => vi.restoreAllMocks());
  afterAll(() => app.close());

  const logs = () => linhas.map((l) => JSON.parse(l) as Record<string, unknown>);

  it("JSON quebrado: 400 com o x-request-id gerado", async () => {
    const resposta = await request(app.getHttpServer())
      .post("/me/profile")
      .set("Content-Type", "application/json")
      .send("{quebrado");

    expect(resposta.status).toBe(400);
    expect(resposta.headers["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("JSON quebrado com x-request-id seguro do cliente: o mesmo volta", async () => {
    const resposta = await request(app.getHttpServer())
      .post("/me/profile")
      .set("Content-Type", "application/json")
      .set("x-request-id", "cliente-abc-123")
      .send("{quebrado");

    expect(resposta.headers["x-request-id"]).toBe("cliente-abc-123");
  });

  it("413 (corpo grande demais): PAYLOAD_TOO_LARGE com x-request-id e aviso no log com o mesmo id", async () => {
    const resposta = await request(app.getHttpServer())
      .post("/me/profile")
      .set("Content-Type", "application/json")
      .send(JSON.stringify({ x: "a".repeat(200_000) }));

    expect(resposta.status).toBe(413);
    expect(resposta.body.code).toBe("PAYLOAD_TOO_LARGE");
    const id = resposta.headers["x-request-id"];
    expect(id).toMatch(/^[0-9a-f-]{36}$/);
    expect(logs()).toContainEqual(
      expect.objectContaining({
        level: "warn",
        message: "Requisição recusada",
        requestId: id,
        status: 413,
        path: "/me/profile",
      }),
    );
  });

  it("o log de um 5xx depois do corpo lido continua com o mesmo requestId do cabeçalho", async () => {
    const resposta = await request(app.getHttpServer())
      .post("/me/profile")
      .set("Content-Type", "application/json")
      .set("x-request-id", "corpo-lido-1")
      .send({ nome: "x" });

    expect(resposta.headers["x-request-id"]).toBe("corpo-lido-1");
    for (const linha of logs()) {
      if (linha["requestId"] !== undefined) expect(linha["requestId"]).toBe("corpo-lido-1");
    }
  });
});
