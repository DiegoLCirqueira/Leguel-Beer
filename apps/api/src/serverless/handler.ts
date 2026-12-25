import type { INestApplication } from "@nestjs/common";
import type { IncomingMessage, ServerResponse } from "node:http";
import { toErrorResponse } from "../common/errors/error-response.js";
import { REQUEST_ID_HEADER, resolveRequestId } from "../common/http/request-id.middleware.js";

export type RequestHandler = (req: IncomingMessage, res: ServerResponse) => Promise<void>;

type Listener = (req: IncomingMessage, res: ServerResponse) => void;

/**
 * Entrega a requisição ao Express do Nest, criando o aplicativo uma vez por instância (a promessa
 * fica em memória e é reaproveitada entre invocações). Se a criação falhar, responde 500 e a
 * próxima invocação tenta de novo.
 */
export function createServerlessHandler(create: () => Promise<INestApplication>): RequestHandler {
  let listener: Promise<Listener> | undefined;

  return async (req, res) => {
    listener ??= create().then(async (app) => {
      await app.init();
      return app.getHttpAdapter().getInstance() as Listener;
    });
    try {
      (await listener)(req, res);
    } catch (error) {
      listener = undefined;
      // Falha ao subir (ex.: WEB_ORIGIN inválido em produção): ainda não passou pelo middleware do Nest,
      // então o id sai daqui; log claro e 500 no formato padrão da API, sem detalhe no corpo.
      const received = req.headers[REQUEST_ID_HEADER];
      const requestId = resolveRequestId(typeof received === "string" ? received : undefined);
      process.stderr.write(
        `${JSON.stringify({ level: "error", message: "Falha ao criar a API", requestId, reason: error instanceof Error ? error.message : "desconhecida" })}\n`,
      );
      res.statusCode = 500;
      res.setHeader(REQUEST_ID_HEADER, requestId);
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify(toErrorResponse(undefined).body));
    }
  };
}
