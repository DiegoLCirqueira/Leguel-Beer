import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AppModule } from "../app.module.js";
import { setupApp } from "../setup-app.js";
import { CATALOGO_DE_EXEMPLOS } from "./catalogo-de-exemplos.js";

/**
 * Módulos que ainda não têm exemplos no Swagger. Cada PR de módulo tira o seu prefixo daqui; quando
 * a lista esvazia, todo endpoint tem exemplo de requisição e de resposta.
 */
const PENDENTES = [
  "/me/profile",
  "/me/role",
  "/me/geladeira",
  "/geladeira",
  "/me/enderecos",
  "/entrega",
  "/me/pedidos",
  "/admin",
  "/cron",
  "/health",
  "/live",
];

interface Media {
  example?: unknown;
}
interface Operacao {
  parameters?: { name: string; in: string; example?: unknown }[];
  requestBody?: { content?: Record<string, Media> };
  responses: Record<string, { content?: Record<string, Media> }>;
}

describe("Swagger: exemplos de requisição e de resposta em todo endpoint", () => {
  let app: INestApplication;
  let operacoes: { rota: string; caminho: string; op: Operacao }[];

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
          caminho,
          op,
        })),
    );
  });

  afterAll(() => app.close());

  const cobertas = () =>
    operacoes.filter(({ caminho }) => !PENDENTES.some((prefixo) => caminho.startsWith(prefixo)));

  it("há módulos já cobertos (a lista de pendentes não engoliu tudo)", () => {
    expect(cobertas().length).toBeGreaterThan(0);
  });

  it("todo corpo de requisição tem exemplo", () => {
    const sem = cobertas()
      .filter(({ op }) => op.requestBody)
      .filter(({ op }) => !Object.values(op.requestBody?.content ?? {}).every((m) => m.example))
      .map(({ rota }) => rota);
    expect(sem).toEqual([]);
  });

  it("toda resposta de sucesso com corpo tem exemplo", () => {
    const sem = cobertas().flatMap(({ rota, op }) =>
      Object.entries(op.responses)
        .filter(([status, r]) => /^2/.test(status) && r.content)
        .filter(([, r]) => !Object.values(r.content ?? {}).every((m) => m.example))
        .map(([status]) => `${rota} ${status}`),
    );
    expect(sem).toEqual([]);
  });

  it("todo parâmetro de rota ou de consulta tem exemplo", () => {
    const sem = cobertas().flatMap(({ rota, op }) =>
      (op.parameters ?? []).filter((p) => p.example === undefined).map((p) => `${rota} ${p.name}`),
    );
    expect(sem).toEqual([]);
  });

  describe("os exemplos validam contra o schema real do shared", () => {
    it.each(Object.entries(CATALOGO_DE_EXEMPLOS))("%s", (_chave, e) => {
      if (e.corpo) expect(e.corpo.schema.safeParse(e.corpo.exemplo).error).toBeUndefined();
      if (e.resposta) {
        expect(e.resposta.schema.safeParse(e.resposta.exemplo).error).toBeUndefined();
      }
      if (e.consulta) {
        // O schema de consulta ignora valor inválido (cai no padrão): o exemplo só vale se, depois de
        // lido, cada parâmetro continuar com o valor escrito (`"true"` vira o booleano `true`).
        const lido = e.consulta.parse(e.parametros) as Record<string, unknown>;
        const relido = Object.fromEntries(
          Object.keys(e.parametros ?? {}).map((k) => [k, String(lido[k])]),
        );
        expect(relido).toEqual(e.parametros);
      }
    });

    it("todo exemplo do catálogo aponta para uma operação que existe", () => {
      const existentes = new Set(operacoes.map(({ rota }) => rota));
      expect(Object.keys(CATALOGO_DE_EXEMPLOS).filter((k) => !existentes.has(k))).toEqual([]);
    });
  });
});
