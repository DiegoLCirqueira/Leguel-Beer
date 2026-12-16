import { Injectable, type LoggerService } from "@nestjs/common";
import { currentRequestId } from "../http/request-id.middleware.js";

type LogContext = Record<string, unknown>;

@Injectable()
export class AppLogger implements LoggerService {
  info(message: string, context: LogContext = {}): void {
    this.write("info", message, context);
  }

  // Aceita error(message, contexto) e a forma do Nest, error(message, stack, context).
  error(message: unknown, detail: LogContext | string = {}, nestContext?: string): void {
    const context: LogContext =
      typeof detail === "string"
        ? { stack: detail, ...(nestContext ? { context: nestContext } : {}) }
        : detail;
    this.write("error", String(message), context);
  }

  // Interface LoggerService do Nest, usada nos logs internos do framework.
  log(message: unknown, context?: string): void {
    this.info(String(message), context ? { context } : {});
  }

  // Aceita warn(message, contexto do Nest) e warn(message, campos do log).
  warn(message: unknown, detail?: LogContext | string): void {
    const context: LogContext = typeof detail === "string" ? { context: detail } : (detail ?? {});
    this.write("warn", String(message), context);
  }

  private write(level: "info" | "warn" | "error", message: string, context: LogContext): void {
    // O id da requisição entra em todo log feito durante ela; o do contexto, se houver, vence.
    const requestId = currentRequestId();
    const line = JSON.stringify({
      level,
      time: new Date().toISOString(),
      message,
      ...(requestId !== undefined && { requestId }),
      ...context,
    });
    (level === "error" ? process.stderr : process.stdout).write(`${line}\n`);
  }
}
