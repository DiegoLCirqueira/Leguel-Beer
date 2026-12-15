import { RequestMethod } from "@nestjs/common";
import { METHOD_METADATA, PATH_METADATA } from "@nestjs/common/constants.js";
import { DiscoveryModule, DiscoveryService, Reflector } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AppModule } from "./app.module.js";
import { DATABASE_HEALTH } from "./modules/health/application/database-health.js";
import { IS_PUBLIC, REQUIRED_ROLE } from "./modules/account/presentation/access.decorators.js";
import type { INestApplication } from "@nestjs/common";

interface Rota {
  rota: string;
  publica: boolean;
  papel: string | undefined;
}

/** Rotas abertas esperadas: rota pública nova muda esta lista no mesmo PR (ADR-009). */
const PUBLICAS_ESPERADAS = [
  "GET /catalogo",
  "GET /catalogo/destaques",
  "GET /catalogo/:slug",
  "GET /cron/expirar-pedidos",
  "GET /entrega/configuracao",
  "GET /health",
  "GET /live",
  "POST /geladeira/validar",
];

const juntar = (...partes: string[]) =>
  "/" +
  partes
    .map((p) => p.replace(/^\/+|\/+$/g, ""))
    .filter(Boolean)
    .join("/");

describe("AppModule: inventário de rotas (guard global fechado, ADR-009)", () => {
  let app: INestApplication;
  let rotas: Rota[];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule, DiscoveryModule] })
      .overrideProvider(DATABASE_HEALTH)
      .useValue({ isUp: () => Promise.resolve(true) })
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
    const reflector = app.get(Reflector);
    rotas = [];
    for (const wrapper of app.get(DiscoveryService).getControllers()) {
      const { instance, metatype } = wrapper;
      if (!instance || !metatype) continue;
      const prefixo = Reflect.getMetadata(PATH_METADATA, metatype) as string | string[];
      const proto = Object.getPrototypeOf(instance) as Record<string, unknown>;
      for (const nome of Object.getOwnPropertyNames(proto)) {
        const handler = proto[nome];
        if (typeof handler !== "function" || nome === "constructor") continue;
        const metodo = Reflect.getMetadata(METHOD_METADATA, handler) as RequestMethod | undefined;
        if (metodo === undefined) continue;
        const caminho = Reflect.getMetadata(PATH_METADATA, handler) as string | string[];
        const alvos = [handler, metatype];
        rotas.push({
          rota: `${RequestMethod[metodo]} ${juntar(String([prefixo].flat()[0]), String([caminho].flat()[0]))}`,
          publica: reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC, alvos) === true,
          papel: reflector.getAllAndOverride<string | undefined>(REQUIRED_ROLE, alvos),
        });
      }
    }
  });

  afterAll(() => app.close());

  it("percorre as rotas registradas (a lista não pode ficar vazia)", () => {
    expect(rotas.length).toBeGreaterThan(30);
  });

  it("as rotas públicas são exatamente as esperadas", () => {
    const publicas = rotas.filter((r) => r.publica).map((r) => r.rota);

    expect(publicas.sort()).toEqual([...PUBLICAS_ESPERADAS].sort());
  });

  it("toda rota de /admin exige o papel admin e nenhuma é pública", () => {
    const admin = rotas.filter((r) => r.rota.split(" ")[1]?.startsWith("/admin"));

    expect(admin.length).toBeGreaterThan(10);
    expect(admin.filter((r) => r.publica || r.papel !== "admin").map((r) => r.rota)).toEqual([]);
  });

  it("nenhuma rota é pública e exige papel ao mesmo tempo", () => {
    expect(rotas.filter((r) => r.publica && r.papel).map((r) => r.rota)).toEqual([]);
  });
});
