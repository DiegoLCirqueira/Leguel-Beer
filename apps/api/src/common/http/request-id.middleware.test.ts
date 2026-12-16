import type { NextFunction, Request, Response } from "express";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppLogger } from "../logging/app-logger.js";
import { REQUEST_ID_HEADER, requestIdMiddleware } from "./request-id.middleware.js";

function run(received?: string): { id: string | undefined; lines: Record<string, unknown>[] } {
  const lines: Record<string, unknown>[] = [];
  vi.spyOn(process.stdout, "write").mockImplementation((chunk) => {
    lines.push(JSON.parse(String(chunk)));
    return true;
  });
  const req = { header: () => received, headers: {} } as unknown as Request;
  const res = { setHeader: vi.fn() } as unknown as Response;
  let id: string | undefined;
  const next: NextFunction = () => {
    id = req.headers[REQUEST_ID_HEADER] as string;
    // Um log de qualquer camada, durante a requisição, sem receber o id de ninguém.
    new AppLogger().info("dentro da requisição");
  };
  requestIdMiddleware(req, res, next);
  return { id, lines };
}

describe("requestIdMiddleware e o log", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("todo log escrito durante a requisição leva o id dela, sem a camada passá-lo", () => {
    const { id, lines } = run("abc-123");

    expect(id).toBe("abc-123");
    expect(lines[0]).toMatchObject({ message: "dentro da requisição", requestId: "abc-123" });
  });

  it("gera um id quando a requisição não traz e o log o usa", () => {
    const { id, lines } = run(undefined);

    expect(id).toMatch(/^[0-9a-f-]{36}$/);
    expect(lines[0]).toMatchObject({ requestId: id });
  });

  it("fora de uma requisição o log não ganha requestId", () => {
    const lines: Record<string, unknown>[] = [];
    vi.spyOn(process.stdout, "write").mockImplementation((chunk) => {
      lines.push(JSON.parse(String(chunk)));
      return true;
    });

    new AppLogger().info("boot");

    expect(lines[0]).not.toHaveProperty("requestId");
  });

  it("o requestId explícito do contexto vence o da requisição", () => {
    const lines: Record<string, unknown>[] = [];
    vi.spyOn(process.stdout, "write").mockImplementation((chunk) => {
      lines.push(JSON.parse(String(chunk)));
      return true;
    });
    const req = { header: () => "da-requisicao", headers: {} } as unknown as Request;
    const res = { setHeader: vi.fn() } as unknown as Response;
    requestIdMiddleware(req, res, () => new AppLogger().info("x", { requestId: "explicito" }));

    expect(lines[0]).toMatchObject({ requestId: "explicito" });
  });

  it.each([
    ["com e-mail", "ana@example.com"],
    ["com espaço", "id com espaco"],
    ["com mais de 128 caracteres", "a".repeat(129)],
    ["com quebra de linha", "abc\nfake"],
  ])("id recebido %s não é aceito: gera outro", (_caso, received) => {
    const { id } = run(received);

    expect(id).not.toBe(received);
    expect(id).toMatch(/^[0-9a-f-]{36}$/);
  });
});
