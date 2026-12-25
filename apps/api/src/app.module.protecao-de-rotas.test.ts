import { RequestMethod } from "@nestjs/common";
import type { INestApplication } from "@nestjs/common";
import { METHOD_METADATA, PATH_METADATA } from "@nestjs/common/constants.js";
import { DiscoveryModule, DiscoveryService, Reflector } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { AppModule } from "./app.module.js";
import { createTestTokens } from "./common/testing/tokens.js";
import {
  EMAIL_CONFIRMATION,
  PROFILE_REPOSITORY,
  TOKEN_VERIFIER,
} from "./modules/account/account.tokens.js";
import { JwksTokenVerifier } from "./modules/account/infrastructure/jwks-token-verifier.js";
import { IS_PUBLIC } from "./modules/account/presentation/access.decorators.js";
import { InMemoryProfileRepository } from "./modules/account/testing/in-memory.js";
import { DATABASE_HEALTH } from "./modules/health/application/database-health.js";

type Metodo = "get" | "post" | "put" | "patch" | "delete";

interface Rota {
  metodo: Metodo;
  caminho: string;
  publica: boolean;
}

const juntar = (...partes: string[]) =>
  "/" +
  partes
    .map((p) => p.replace(/^\/+|\/+$/g, ""))
    .filter(Boolean)
    .join("/");

/**
 * Percorre TODA rota registrada que não é pública: sem token ou com token inválido a resposta é 401
 * e, em /admin, um cliente com token válido recebe 403. Complementa o inventário (que só lê os
 * metadados) e o teste do guard (que usa uma rota de mentira): aqui o guard global é exercitado em
 * cada rota real, então uma rota nova ou um `@Public()` esquecido derruba o teste. Não toca o banco:
 * o guard barra antes do handler.
 */
describe("AppModule: toda rota protegida barra sem token e, em /admin, barra cliente", () => {
  const tokens = createTestTokens();
  let app: INestApplication;
  let protegidas: Rota[];

  beforeAll(async () => {
    // São ~90 requisições do mesmo IP em poucos segundos: sem isto o Throttler (100/min) daria 429.
    vi.stubEnv("THROTTLE_LIMIT", "100000");
    const verifier = new JwksTokenVerifier("http://jwks.test", tokens.issuer, (() =>
      Promise.resolve(new Response(JSON.stringify(tokens.jwks)))) as typeof fetch);
    const moduleRef = await Test.createTestingModule({ imports: [AppModule, DiscoveryModule] })
      .overrideProvider(DATABASE_HEALTH)
      .useValue({ isUp: () => Promise.resolve(true) })
      .overrideProvider(TOKEN_VERIFIER)
      .useValue(verifier)
      .overrideProvider(PROFILE_REPOSITORY)
      .useValue(new InMemoryProfileRepository())
      .overrideProvider(EMAIL_CONFIRMATION)
      .useValue({ isConfirmed: () => Promise.resolve(true), exists: () => Promise.resolve(true) })
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
    const reflector = app.get(Reflector);
    const rotas: Rota[] = [];
    for (const { instance, metatype } of app.get(DiscoveryService).getControllers()) {
      if (!instance || !metatype) continue;
      const prefixo = Reflect.getMetadata(PATH_METADATA, metatype) as string | string[];
      const proto = Object.getPrototypeOf(instance) as Record<string, unknown>;
      for (const nome of Object.getOwnPropertyNames(proto)) {
        const handler = proto[nome];
        if (typeof handler !== "function" || nome === "constructor") continue;
        const metodo = Reflect.getMetadata(METHOD_METADATA, handler) as RequestMethod | undefined;
        if (metodo === undefined) continue;
        const caminho = Reflect.getMetadata(PATH_METADATA, handler) as string | string[];
        const publica =
          reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC, [handler, metatype]) === true;
        // @Controller/@Get aceitam lista de caminhos: cada combinação é uma rota.
        for (const pre of [prefixo].flat()) {
          for (const cam of [caminho].flat()) {
            rotas.push({
              metodo: RequestMethod[metodo].toLowerCase() as Metodo,
              caminho: juntar(String(pre), String(cam)).replace(
                /:\w+/g,
                "00000000-0000-4000-8000-000000000000",
              ),
              publica,
            });
          }
        }
      }
    }
    protegidas = rotas.filter((r) => !r.publica);
  });

  afterAll(async () => {
    await app.close();
    vi.unstubAllEnvs();
  });

  const chamar = (rota: Rota, token?: string) => {
    const http = request(app.getHttpServer());
    const chamada = http[rota.metodo](rota.caminho);
    return token ? chamada.set({ Authorization: `Bearer ${token}` }) : chamada;
  };

  it("encontra as rotas protegidas de /me e de /admin (a lista não pode ficar vazia)", () => {
    expect(protegidas.filter((r) => r.caminho.startsWith("/me")).length).toBeGreaterThanOrEqual(16);
    expect(protegidas.filter((r) => r.caminho.startsWith("/admin")).length).toBeGreaterThanOrEqual(
      20,
    );
  });

  it("sem token, toda rota protegida responde 401", async () => {
    const erradas: string[] = [];
    for (const rota of protegidas) {
      const status = (await chamar(rota)).status;
      if (status !== 401) erradas.push(`${rota.metodo.toUpperCase()} ${rota.caminho} -> ${status}`);
    }

    expect(erradas).toEqual([]);
  });

  it("com token adulterado, toda rota protegida responde 401", async () => {
    const erradas: string[] = [];
    for (const rota of protegidas) {
      const status = (await chamar(rota, tokens.tampered())).status;
      if (status !== 401) erradas.push(`${rota.metodo.toUpperCase()} ${rota.caminho} -> ${status}`);
    }

    expect(erradas).toEqual([]);
  });

  it("cliente com token válido recebe 403 em toda rota de /admin", async () => {
    const erradas: string[] = [];
    for (const rota of protegidas.filter((r) => r.caminho.startsWith("/admin"))) {
      const status = (await chamar(rota, tokens.customer())).status;
      if (status !== 403) erradas.push(`${rota.metodo.toUpperCase()} ${rota.caminho} -> ${status}`);
    }

    expect(erradas).toEqual([]);
  });
});
