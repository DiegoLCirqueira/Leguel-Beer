import { caminhoDeEnvioRespostaSchema } from "@leguele/shared";
import type { INestApplication } from "@nestjs/common";
import { APP_FILTER, APP_PIPE } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CommonModule } from "../../../common/common.module.js";
import { AllExceptionsFilter } from "../../../common/http/all-exceptions.filter.js";
import { AppLogger } from "../../../common/logging/app-logger.js";
import { PrismaModule } from "../../../common/prisma/prisma.module.js";
import { PrismaService } from "../../../common/prisma/prisma.service.js";
import { resetDatabase } from "../../../common/testing/database.js";
import { createTestTokens } from "../../../common/testing/tokens.js";
import { ZodValidationPipe } from "../../../common/validation/zod-validation.pipe.js";
import { AccountModule } from "../../account/account.module.js";
import { TOKEN_VERIFIER } from "../../account/account.tokens.js";
import { JwksTokenVerifier } from "../../account/infrastructure/jwks-token-verifier.js";
import { CatalogModule } from "../catalog.module.js";
import { PHOTO_STORAGE } from "../catalog.tokens.js";
import { InMemoryPhotoStorage } from "../testing/photo-fakes.js";

const webp = (size: number): Uint8Array => {
  const bytes = new Uint8Array(size);
  bytes.set([0x52, 0x49, 0x46, 0x46], 0);
  bytes.set([0x57, 0x45, 0x42, 0x50], 8);
  new DataView(bytes.buffer).setUint32(4, size - 8, true);
  return bytes;
};

interface Registro {
  nivel: string;
  mensagem: string;
  contexto: unknown;
}

/** A fiação do módulo: a falha ao apagar o envio vira o aviso do log, só com o tipo do erro. */
describe("foto da cerveja: aviso de limpeza do envio (módulo real, banco real, armazenamento falso)", () => {
  const tokens = createTestTokens();
  const adminToken = tokens.admin();
  const storage = new InMemoryPhotoStorage();
  const registros: Registro[] = [];
  let app: INestApplication;
  let prisma: PrismaService;
  let beerId: string;

  beforeAll(async () => {
    const verifier = new JwksTokenVerifier("http://jwks.test", tokens.issuer, (() =>
      Promise.resolve(new Response(JSON.stringify(tokens.jwks)))) as typeof fetch);
    const anota = (nivel: string) => (mensagem: unknown, contexto?: unknown) => {
      registros.push({ nivel, mensagem: String(mensagem), contexto });
    };
    const moduleRef = await Test.createTestingModule({
      imports: [CommonModule, PrismaModule, AccountModule, CatalogModule],
      providers: [
        { provide: APP_FILTER, useClass: AllExceptionsFilter },
        { provide: APP_PIPE, useClass: ZodValidationPipe },
      ],
    })
      .overrideProvider(TOKEN_VERIFIER)
      .useValue(verifier)
      .overrideProvider(PHOTO_STORAGE)
      .useValue(storage)
      .overrideProvider(AppLogger)
      .useValue({
        info: anota("info"),
        warn: anota("warn"),
        error: anota("error"),
        log: anota("info"),
      })
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    registros.length = 0;
    storage.uploads.clear();
    storage.published.clear();
    storage.deleted.length = 0;
    storage.tokens.length = 0;
    storage.failDelete = true;
    await prisma.profile.create({
      data: { id: tokens.adminId, email: "admin@leguele.test", role: "ADMIN" },
    });
    const category = await prisma.category.create({ data: { slug: "ipa", name: "IPA", order: 1 } });
    beerId = (
      await prisma.beer.create({
        data: {
          slug: "mare-alta",
          name: "Maré Alta",
          style: "IPA",
          categoryId: category.id,
          abv: 5,
          ibu: 30,
          volumeMl: 500,
          priceCents: 3000,
        },
      })
    ).id;
  });

  afterAll(() => app.close());

  const post = (path: string, body?: object) => {
    const req = request(app.getHttpServer())
      .post(path)
      .set("Authorization", `Bearer ${adminToken}`);
    return body ? req.send(body) : req;
  };

  it("o apagar do envio falha depois do publicar: 200, a cerveja ganha a foto e sai o aviso, sem caminho nem token", async () => {
    const caminho = caminhoDeEnvioRespostaSchema.parse(
      (await post("/admin/cervejas/foto/caminho")).body,
    ).caminho;
    storage.uploads.set(caminho, webp(2_000));

    const response = await post(`/admin/cervejas/${beerId}/foto`, { caminho });

    expect(response.status).toBe(200);
    expect((await prisma.beer.findUniqueOrThrow({ where: { id: beerId } })).imageUrl).toMatch(
      /\.webp$/,
    );
    const avisos = registros.filter((r) => r.mensagem === "Falha ao apagar o envio da foto");
    expect(avisos).toEqual([
      {
        nivel: "warn",
        mensagem: "Falha ao apagar o envio da foto",
        contexto: { error: { name: "PhotoStorageUnavailableError" } },
      },
    ]);
    const tudo = JSON.stringify(registros);
    expect(tudo).not.toContain(caminho);
    expect(tudo).not.toContain(adminToken);
  });
});
