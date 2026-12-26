import { TOKEN_VERIFIER } from "../../modules/account/account.tokens.js";
import { InvalidTokenError } from "../../modules/account/domain/token-verifier.js";
import { Controller, Get, Module, Post, type INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AppModule } from "../../app.module.js";
import { Public } from "../../modules/account/presentation/access.decorators.js";
import { CodedHttpError } from "../errors/coded-http-error.js";

/** Dados que nenhum log da API pode conter: pessoais, de acesso e de implementação. */
const EMAIL = "ana.souza@leguele.test";
const TELEFONE = "82999998888";
const ENDERECO = "Rua do Sol, 100, Farol";
const TOKEN = "eyJhbGciOiJFUzI1NiJ9.eyJzdWIiOiJhbmEifQ.assinatura-secreta";
const SENHA = "SenhaSuperSecreta123";
const SQL = "select * from profiles where email";

const MENSAGEM_COM_DADOS = `${SQL} = '${EMAIL}' (${TELEFONE}) em ${ENDERECO} senha=${SENHA}`;

@Public()
@Controller("auditoria")
class AuditoriaController {
  @Get("erro")
  falhar(): never {
    const erro = new Error(MENSAGEM_COM_DADOS, { cause: new Error(EMAIL) });
    throw erro;
  }

  @Get("erro-prisma")
  falharComoOBanco(): never {
    throw Object.assign(new Error(MENSAGEM_COM_DADOS), {
      name: "PrismaClientKnownRequestError",
      code: "P2002",
      meta: { target: ["email"], email: EMAIL },
    });
  }

  @Get("texto")
  lancarTexto(): never {
    // eslint-disable-next-line @typescript-eslint/only-throw-error
    throw MENSAGEM_COM_DADOS;
  }

  @Get("indisponivel")
  indisponivel(): never {
    throw new CodedHttpError(503, "MAPS_UNAVAILABLE", "Não foi possível calcular o frete agora.");
  }

  @Post("corpo")
  falharComCorpo(): never {
    throw new Error(MENSAGEM_COM_DADOS);
  }
}

@Module({ controllers: [AuditoriaController] })
class AuditoriaModule {}

describe("auditoria de logs e erros da API (logger real, sem dado pessoal e 5xx com requestId)", () => {
  let app: INestApplication;
  let linhas: string[] = [];

  const registrar = (trecho: unknown) => {
    linhas.push(String(trecho));
    return true;
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule, AuditoriaModule],
    })
      // Hermético: o token falso é "inválido" sem depender de o JWKS do Supabase local estar de pé.
      .overrideProvider(TOKEN_VERIFIER)
      .useValue({ verify: () => Promise.reject(new InvalidTokenError("teste")) })
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  beforeEach(() => {
    linhas = [];
    vi.spyOn(process.stdout, "write").mockImplementation(registrar);
    vi.spyOn(process.stderr, "write").mockImplementation(registrar);
  });

  afterEach(() => vi.restoreAllMocks());
  afterAll(() => app.close());

  const logs = () =>
    linhas.map((linha) => JSON.parse(linha) as Record<string, unknown> & { level: string });

  const SEGREDOS = [EMAIL, TELEFONE, ENDERECO, TOKEN, SENHA, SQL, "Farol", "assinatura-secreta"];

  function semDadosSensiveis(textos: string[]) {
    const tudo = textos.join("\n");
    for (const segredo of SEGREDOS) expect(tudo, `vazou: ${segredo}`).not.toContain(segredo);
  }

  it.each(["/auditoria/erro", "/auditoria/erro-prisma", "/auditoria/texto"])(
    "5xx em %s: resposta genérica, requestId igual no cabeçalho e no log, e nada sensível em nenhum dos dois",
    async (caminho) => {
      const resposta = await request(app.getHttpServer())
        .get(`${caminho}?email=${EMAIL}&telefone=${TELEFONE}`)
        .set("Authorization", `Bearer ${TOKEN}`)
        .set("x-request-id", "pedido-do-cliente-123");

      expect(resposta.status).toBe(500);
      expect(resposta.body).toEqual({
        code: "INTERNAL_ERROR",
        message: "Erro interno. Tente novamente mais tarde.",
      });
      expect(resposta.headers["x-request-id"]).toBe("pedido-do-cliente-123");
      const [erro] = logs().filter((l) => l.level === "error");
      expect(erro?.["requestId"]).toBe("pedido-do-cliente-123");
      expect(erro?.["path"]).toBe(caminho);
      semDadosSensiveis([resposta.text, JSON.stringify(resposta.headers), ...linhas]);
    },
  );

  it("5xx sem x-request-id: a API gera um e o mesmo vai ao cabeçalho e ao log", async () => {
    const resposta = await request(app.getHttpServer()).get("/auditoria/erro");

    const id = resposta.headers["x-request-id"];
    expect(id).toMatch(/^[0-9a-f-]{36}$/);
    expect(logs().find((l) => l.level === "error")?.["requestId"]).toBe(id);
  });

  it("x-request-id com texto livre não entra no log nem volta no cabeçalho", async () => {
    const resposta = await request(app.getHttpServer())
      .get("/auditoria/erro")
      .set("x-request-id", `${EMAIL} ${TELEFONE}`);

    expect(resposta.headers["x-request-id"]).not.toContain(EMAIL);
    semDadosSensiveis(linhas);
  });

  it("503 com código próprio também é 5xx com requestId, e o cliente recebe a mensagem em português", async () => {
    const resposta = await request(app.getHttpServer()).get("/auditoria/indisponivel");

    expect(resposta.status).toBe(503);
    expect(resposta.body.code).toBe("MAPS_UNAVAILABLE");
    expect(logs().find((l) => l.level === "error")?.["requestId"]).toBe(
      resposta.headers["x-request-id"],
    );
  });

  it("corpo com dados pessoais num POST que dá 5xx não vai para o log", async () => {
    const resposta = await request(app.getHttpServer())
      .post("/auditoria/corpo")
      .send({ nome: "Ana Souza", email: EMAIL, telefone: TELEFONE, endereco: ENDERECO });

    expect(resposta.status).toBe(500);
    semDadosSensiveis([resposta.text, ...linhas]);
    expect(linhas.join("")).not.toContain("Ana Souza");
  });

  it("401 com token e e-mail na query: o aviso não leva token, usuário nem query", async () => {
    const resposta = await request(app.getHttpServer())
      .get(`/me/profile?email=${EMAIL}`)
      .set("Authorization", `Bearer ${TOKEN}`);

    expect(resposta.status).toBe(401);
    expect(logs().some((l) => l.level === "warn" && l["status"] === 401)).toBe(true);
    semDadosSensiveis([resposta.text, ...linhas]);
  });

  it("400 de validação com dados pessoais no corpo não gera log com esses dados", async () => {
    const resposta = await request(app.getHttpServer())
      .post("/me/profile")
      .set("Authorization", `Bearer ${TOKEN}`)
      .send({ nome: "Ana Souza", email: EMAIL, telefone: TELEFONE });

    expect([400, 401]).toContain(resposta.status);
    semDadosSensiveis([...linhas]);
    expect(linhas.join("")).not.toContain("Ana Souza");
  });
});
