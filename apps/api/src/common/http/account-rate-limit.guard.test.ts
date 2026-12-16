import { HttpException, type ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { describe, expect, it } from "vitest";
import { AccountRateLimit, AccountRateLimitGuard } from "./account-rate-limit.guard.js";
import { AccountRateLimiter } from "./account-rate-limiter.js";

const REGRA = { group: "escritas", limit: 2, windowMs: 60_000 };

class SemLimite {
  metodo(): void {}
}

class ComLimite {
  @AccountRateLimit(REGRA)
  metodo(): void {}

  @AccountRateLimit({ ...REGRA, group: "outro-grupo" })
  outro(): void {}
}

function contexto(alvo: new () => object, metodo: string, user?: { id: string }): ExecutionContext {
  return {
    getHandler: () => (alvo.prototype as Record<string, () => void>)[metodo],
    getClass: () => alvo,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

function guardComLimiter() {
  const limiter = new AccountRateLimiter(() => 0);
  const chamadas: string[] = [];
  const original = limiter.allow.bind(limiter);
  limiter.allow = (group, key, rule) => {
    chamadas.push(`${group}:${key}`);
    return original(group, key, rule);
  };
  return { guard: new AccountRateLimitGuard(new Reflector(), limiter), chamadas };
}

describe("AccountRateLimitGuard", () => {
  it("rota sem @AccountRateLimit passa e nem toca no contador", () => {
    const { guard, chamadas } = guardComLimiter();

    expect(guard.canActivate(contexto(SemLimite, "metodo", { id: "ana" }))).toBe(true);
    expect(chamadas).toEqual([]);
  });

  it("requisição sem conta (rota pública) passa e não gasta cota de ninguém", () => {
    const { guard, chamadas } = guardComLimiter();

    for (let i = 0; i < 10; i++) {
      expect(guard.canActivate(contexto(ComLimite, "metodo"))).toBe(true);
    }
    expect(chamadas).toEqual([]);
  });

  it("acima do limite responde 429, e a cota é por conta", () => {
    const { guard } = guardComLimiter();
    const ana = contexto(ComLimite, "metodo", { id: "ana" });

    expect(guard.canActivate(ana)).toBe(true);
    expect(guard.canActivate(ana)).toBe(true);
    expect(() => guard.canActivate(ana)).toThrowError(
      expect.objectContaining({ status: 429 }) as HttpException,
    );
    expect(guard.canActivate(contexto(ComLimite, "metodo", { id: "bia" }))).toBe(true);
  });

  it("rotas de grupos diferentes não dividem a cota da conta", () => {
    const { guard } = guardComLimiter();
    const ana = { id: "ana" };
    guard.canActivate(contexto(ComLimite, "metodo", ana));
    guard.canActivate(contexto(ComLimite, "metodo", ana));

    expect(guard.canActivate(contexto(ComLimite, "outro", ana))).toBe(true);
  });
});
