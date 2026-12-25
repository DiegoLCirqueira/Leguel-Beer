import { Controller, Get, type INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createServerlessHandler } from "./handler.js";

@Controller("live")
class LiveStub {
  @Get()
  live() {
    return { status: "ok" };
  }
}

async function buildApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ controllers: [LiveStub] }).compile();
  return moduleRef.createNestApplication();
}

describe("handler serverless da API", () => {
  it("cria o aplicativo uma vez só, na primeira requisição, e o reaproveita nas seguintes", async () => {
    let created = 0;
    const handler = createServerlessHandler(async () => {
      created += 1;
      return buildApp();
    });

    const first = await request(handler).get("/live");
    const second = await request(handler).get("/live");
    const third = await request(handler).get("/live");

    expect([first.status, second.status, third.status]).toEqual([200, 200, 200]);
    expect(first.body).toEqual({ status: "ok" });
    expect(created).toBe(1);
  });

  it("se o aplicativo falhar ao subir, a falha chega à requisição e a próxima tenta de novo", async () => {
    let attempts = 0;
    const handler = createServerlessHandler(async () => {
      attempts += 1;
      if (attempts === 1) throw new Error("WEB_ORIGIN inválido em produção");
      return buildApp();
    });

    const failed = await request(handler).get("/live");
    const retried = await request(handler).get("/live");

    expect(failed.status).toBe(500);
    expect(retried.status).toBe(200);
    expect(attempts).toBe(2);
  });
  describe("quando o aplicativo não sobe (500 antes do Nest)", () => {
    const falha = () =>
      createServerlessHandler(async () => {
        throw new Error("WEB_ORIGIN inválido em produção");
      });

    it("responde no mesmo formato de erro interno da API, sem detalhe", async () => {
      const resposta = await request(falha()).get("/live");

      expect(resposta.status).toBe(500);
      expect(resposta.body).toEqual({
        code: "INTERNAL_ERROR",
        message: "Erro interno. Tente novamente mais tarde.",
      });
    });

    it("devolve x-request-id: o recebido, se for válido, ou um gerado", async () => {
      const recebido = await request(falha()).get("/live").set("x-request-id", "abc-123");
      const gerado = await request(falha()).get("/live");
      const invalido = await request(falha()).get("/live").set("x-request-id", "a b;c");

      expect(recebido.headers["x-request-id"]).toBe("abc-123");
      expect(gerado.headers["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/);
      expect(invalido.headers["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/);
    });

    it("o log da falha leva o mesmo requestId da resposta", async () => {
      const escrito: string[] = [];
      const espiao = vi.spyOn(process.stderr, "write").mockImplementation((trecho) => {
        escrito.push(String(trecho));
        return true;
      });
      try {
        const resposta = await request(falha()).get("/live");
        const linha = escrito.find((l) => l.includes("Falha ao criar a API"));
        const id = resposta.headers["x-request-id"];
        expect(id).toBeTruthy();
        expect(JSON.parse(linha ?? "{}").requestId).toBe(id);
      } finally {
        espiao.mockRestore();
      }
    });
  });
});
