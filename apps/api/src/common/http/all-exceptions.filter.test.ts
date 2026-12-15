import type { ArgumentsHost } from "@nestjs/common";
import { describe, expect, it } from "vitest";
import type { AppLogger } from "../logging/app-logger.js";
import { AllExceptionsFilter } from "./all-exceptions.filter.js";

interface Registro {
  nivel: "error" | "warn";
  mensagem: string;
  contexto: Record<string, unknown>;
}

function executar(excecao: unknown) {
  const registros: Registro[] = [];
  const logger = {
    error: (mensagem: string, contexto: Record<string, unknown>) =>
      registros.push({ nivel: "error", mensagem, contexto }),
    warn: (mensagem: string, contexto: Record<string, unknown>) =>
      registros.push({ nivel: "warn", mensagem, contexto }),
  } as unknown as AppLogger;
  const resposta: { status?: number; corpo?: unknown } = {};
  const res = {
    status(codigo: number) {
      resposta.status = codigo;
      return this;
    },
    json(corpo: unknown) {
      resposta.corpo = corpo;
    },
  };
  const req = {
    originalUrl: "/pedidos?busca=ana@exemplo.com",
    method: "GET",
    header: () => "req-1",
  };
  const host = { switchToHttp: () => ({ getRequest: () => req, getResponse: () => res }) };
  new AllExceptionsFilter(logger).catch(excecao, host as unknown as ArgumentsHost);
  return { registros, resposta };
}

function erroDoLog(excecao: unknown): Record<string, unknown> {
  const { registros } = executar(excecao);
  expect(registros).toHaveLength(1);
  return registros[0]!.contexto["error"] as Record<string, unknown>;
}

describe("AllExceptionsFilter: o que o log de erro guarda da exceção", () => {
  it.each([
    ["texto", "senha=123 do cliente ana@exemplo.com", { type: "string" }],
    ["número", 42, { type: "number" }],
    ["objeto", { cpf: "000.000.000-00" }, { type: "object" }],
    ["nulo", null, { type: "object" }],
  ])("exceção que não é Error (%s): só o tipo, nunca o conteúdo", (_caso, excecao, esperado) => {
    const { registros, resposta } = executar(excecao);

    expect(registros[0]?.contexto["error"]).toEqual(esperado);
    expect(JSON.stringify(registros)).not.toMatch(/senha|ana@|cpf|000\.000/);
    expect(resposta).toEqual({
      status: 500,
      corpo: { code: "INTERNAL_ERROR", message: "Erro interno. Tente novamente mais tarde." },
    });
  });

  it("Error comum: nome e nada mais (a mensagem e a pilha ficam de fora)", () => {
    const erro = new TypeError("falhou para ana@exemplo.com");

    expect(erroDoLog(erro)).toEqual({ name: "TypeError" });
  });

  it("código seguro entra no log", () => {
    const erro = Object.assign(new Error("x"), { code: "P2002" });

    expect(erroDoLog(erro)).toEqual({ name: "Error", code: "P2002" });
  });

  it.each([
    ["com espaço e dado pessoal", "ana silva"],
    ["com quebra de linha (imita quadro de pilha)", "X\n    at Object.<anonymous> (/src/a.ts:1:1)"],
    ["longo demais", "A".repeat(61)],
    ["vazio", ""],
  ])("código %s vira [omitido]", (_caso, codigo) => {
    const erro = Object.assign(new Error("x"), { code: codigo });

    expect(erroDoLog(erro)).toEqual({ name: "Error", code: "[omitido]" });
  });

  it("nome do erro com texto livre vira [omitido]", () => {
    const erro = new Error("x");
    erro.name = "Falha: ana@exemplo.com";

    expect(erroDoLog(erro)).toEqual({ name: "[omitido]" });
  });

  it("código que não é texto não entra no log", () => {
    const erro = Object.assign(new Error("x"), { code: 500 });

    expect(erroDoLog(erro)).toEqual({ name: "Error" });
  });
});
