import {
  Body,
  Controller,
  Get,
  HttpException,
  Module,
  Post,
  type INestApplication,
} from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { z } from "zod";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { AppModule } from "../../app.module.js";
import { AppLogger } from "../logging/app-logger.js";
import { Public } from "../../modules/account/presentation/access.decorators.js";
import { zodDto } from "../validation/zod-dto.js";

class QuantidadeDto extends zodDto(z.object({ quantidade: z.number() })) {}

// Rotas de sonda do teste: públicas, porque o guard global fecha as rotas por padrão.
@Public()
@Controller("exemplo")
class ExemploController {
  @Post("validacao")
  validar(@Body() body: QuantidadeDto): { quantidade: number } {
    return { quantidade: body.quantidade };
  }

  @Get("erro")
  falhar(): never {
    throw new Error("select * from usuarios falhou: senha=123");
  }

  @Get("limite")
  limitar(): never {
    throw new HttpException("Too Many Requests", 429);
  }
}

@Module({ controllers: [ExemploController] })
class ExemploModule {}

class FakeLogger {
  entries: { level: string; message: string; context?: Record<string, unknown> }[] = [];
  info(message: string, context?: Record<string, unknown>): void {
    this.entries.push({ level: "info", message, context });
  }
  error(message: string, context?: Record<string, unknown>): void {
    this.entries.push({ level: "error", message, context });
  }
  warn(message: string, context?: Record<string, unknown>): void {
    this.entries.push({ level: "warn", message, context });
  }
}

describe("erros padronizados via HTTP", () => {
  let app: INestApplication;
  const logger = new FakeLogger();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule, ExemploModule] })
      .overrideProvider(AppLogger)
      .useValue(logger)
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  beforeEach(() => {
    logger.entries = [];
  });

  afterAll(async () => {
    await app.close();
  });

  it("devolve 400 VALIDATION_ERROR com o campo inválido em details", async () => {
    const response = await request(app.getHttpServer())
      .post("/exemplo/validacao")
      .send({ quantidade: "abc" });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ERROR");
    expect(typeof response.body.message).toBe("string");
    expect(response.body.details).toEqual([expect.objectContaining({ field: "quantidade" })]);
  });

  it("aceita a entrada válida", async () => {
    const response = await request(app.getHttpServer())
      .post("/exemplo/validacao")
      .send({ quantidade: 3 });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ quantidade: 3 });
  });

  it("devolve 500 INTERNAL_ERROR sem vazar stack nem a mensagem original", async () => {
    const response = await request(app.getHttpServer()).get("/exemplo/erro");

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      code: "INTERNAL_ERROR",
      message: "Erro interno. Tente novamente mais tarde.",
    });
    expect(response.text).not.toContain("select * from usuarios");
    expect(response.text).not.toContain("senha=123");
    expect(response.text).not.toMatch(/\bat .*\(.*:\d+:\d+\)/);
  });

  it("registra o erro no log com o mesmo id do cabeçalho x-request-id", async () => {
    const response = await request(app.getHttpServer()).get("/exemplo/erro");

    const requestId = response.headers["x-request-id"];
    expect(requestId).toBeTruthy();
    const logged = logger.entries.find((e) => e.level === "error");
    expect(logged?.context).toMatchObject({ requestId });
  });

  it("reaproveita o x-request-id recebido", async () => {
    const response = await request(app.getHttpServer())
      .get("/exemplo/erro")
      .set("x-request-id", "abc-123");

    expect(response.headers["x-request-id"]).toBe("abc-123");
  });

  it("devolve 404 NOT_FOUND no formato padrão", async () => {
    const response = await request(app.getHttpServer()).get("/nao-existe");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ code: "NOT_FOUND", message: "Recurso não encontrado." });
  });
  it.each([
    [
      "JSON quebrado no corpo",
      () =>
        request(app.getHttpServer())
          .post("/exemplo/validacao")
          .set("content-type", "application/json")
          .send("{ruim"),
      400,
      "BAD_REQUEST",
    ],
    [
      "corpo maior que o limite",
      () =>
        request(app.getHttpServer())
          .post("/exemplo/validacao")
          .set("content-type", "application/json")
          .send(JSON.stringify({ quantidade: 1, lixo: "x".repeat(300_000) })),
      413,
      "PAYLOAD_TOO_LARGE",
    ],
    [
      "URL com escape inválido",
      () => request(app.getHttpServer()).get("/catalogo/%E0%A4%A"),
      400,
      "BAD_REQUEST",
    ],
    [
      "método que a rota não tem",
      () => request(app.getHttpServer()).delete("/catalogo"),
      404,
      "NOT_FOUND",
    ],
  ])(
    "%s: o mesmo formato { code, message } em português, sem stack nem texto do parser",
    async (_caso, enviar, status, code) => {
      const resposta = await enviar();

      expect(resposta.status).toBe(status);
      expect(Object.keys(resposta.body).sort()).toEqual(["code", "message"]);
      expect(resposta.body.code).toBe(code);
      expect(resposta.body.message).toMatch(/\.$/);
      expect(resposta.body.message).not.toMatch(/JSON|Unexpected|position|body-parser|at \S+:\d+/i);
    },
  );

  it("o log de erro grava só o caminho: a query string (busca, cursor) não entra", async () => {
    await request(app.getHttpServer()).get("/exemplo/erro?busca=ana@leguele.test&cursor=abc");

    const logged = logger.entries.find((e) => e.level === "error");
    expect(logged?.context).toMatchObject({ method: "GET", path: "/exemplo/erro" });
    expect(JSON.stringify(logger.entries)).not.toContain("ana@leguele.test");
  });

  it.each([
    ["401 sem token", "/admin/resumo?busca=ana@leguele.test", 401],
    ["429 do limite", "/exemplo/limite?busca=ana@leguele.test", 429],
  ])(
    "registra %s como aviso só com método, rota sem query, status e id",
    async (_nome, path, status) => {
      const response = await request(app.getHttpServer())
        .get(path)
        .set("Authorization", status === 401 ? "Bearer segredo.do.token" : "");

      const warned = logger.entries.filter((e) => e.level === "warn");
      expect(warned).toHaveLength(1);
      expect(warned[0]?.context).toEqual({
        requestId: response.headers["x-request-id"],
        method: "GET",
        path: path.split("?")[0],
        status,
      });
      const todo = JSON.stringify(logger.entries);
      expect(todo).not.toContain("ana@leguele.test");
      expect(todo).not.toContain("segredo.do.token");
    },
  );

  it("erro de validação (400) e rota inexistente (404) não geram aviso", async () => {
    await request(app.getHttpServer()).post("/exemplo/validacao").send({ quantidade: "x" });
    await request(app.getHttpServer()).get("/nao-existe");

    expect(logger.entries.filter((e) => e.level === "warn")).toEqual([]);
  });
});
