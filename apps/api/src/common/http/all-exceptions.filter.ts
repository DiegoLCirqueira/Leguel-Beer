import { Catch, type ArgumentsHost, type ExceptionFilter } from "@nestjs/common";
import type { Request, Response } from "express";
import { toErrorResponse } from "../errors/error-response.js";
import { AppLogger } from "../logging/app-logger.js";
import { describeForLog } from "../logging/describe-error.js";
import { REQUEST_ID_HEADER } from "./request-id.middleware.js";

/** 401, 403, 413 e 429 viram aviso no log; 400 e 404 são ruído do uso normal. */
const WATCHED_STATUS = new Set([401, 403, 413, 429]);

/**
 * 503 esperados de um serviço de apoio fora do ar (hoje só a queda do Auth): numa queda vêm um por
 * requisição, então saem como aviso enxuto, sem a descrição do erro, e não disparam o alerta de erro.
 */
/** 503 esperados (queda ou sobrecarga passageira): viram aviso enxuto, não erro por requisição. */
const EXPECTED_OUTAGE_MESSAGES = new Map([
  ["AUTH_UNAVAILABLE", "Serviço de apoio indisponível"],
  ["ORDER_BUSY", "Criação de pedido ocupada"],
]);

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(private readonly logger: AppLogger) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();
    const { status, body } = toErrorResponse(exception);

    // Só o caminho: a query string traz busca e cursor, que podem ter dado pessoal.
    const path = req.originalUrl.split("?")[0];
    const outageMessage = status === 503 ? EXPECTED_OUTAGE_MESSAGES.get(body.code) : undefined;
    if (outageMessage) {
      this.logger.warn(outageMessage, {
        requestId: req.header(REQUEST_ID_HEADER),
        method: req.method,
        path,
        status,
        code: body.code,
      });
    } else if (status >= 500) {
      this.logger.error("Erro não tratado", {
        requestId: req.header(REQUEST_ID_HEADER),
        method: req.method,
        path,
        error: describeForLog(exception),
      });
    } else if (WATCHED_STATUS.has(status)) {
      // Sinal de abuso ou de erro de configuração (token recusado, papel errado, corpo grande demais, limite estourado):
      // sem usuário, token, corpo nem query.
      this.logger.warn("Requisição recusada", {
        requestId: req.header(REQUEST_ID_HEADER),
        method: req.method,
        path,
        status,
      });
    }
    res.status(status).json(body);
  }
}
