import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

export const REQUEST_ID_HEADER = "x-request-id";

/** Só caracteres de identificador: o id do cliente vai para o cabeçalho e para todo log. */
const SAFE_REQUEST_ID = /^[A-Za-z0-9._-]{1,128}$/;

const requestContext = new AsyncLocalStorage<{ requestId: string }>();

/** O id da requisição em andamento, para o log de qualquer camada; fora de uma requisição, nada. */
export function currentRequestId(): string | undefined {
  return requestContext.getStore()?.requestId;
}

export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const received = req.header(REQUEST_ID_HEADER);
  const requestId = received && SAFE_REQUEST_ID.test(received) ? received : randomUUID();
  req.headers[REQUEST_ID_HEADER] = requestId;
  res.setHeader(REQUEST_ID_HEADER, requestId);
  requestContext.run({ requestId }, next);
}
