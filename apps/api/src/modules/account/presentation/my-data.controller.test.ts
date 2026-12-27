import type { ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { describe, expect, it } from "vitest";
import { AccountRateLimitGuard } from "../../../common/http/account-rate-limit.guard.js";
import { AccountRateLimiter } from "../../../common/http/account-rate-limiter.js";
import { MyDataController } from "./my-data.controller.js";

const HORA = 3_600_000;

/** O limite da rota como o guard o aplica: 5 por conta numa janela de 1 hora. */
describe("limite de GET /me/dados", () => {
  const contexto = (accountId: string): ExecutionContext =>
    ({
      getHandler: () => MyDataController.prototype.read,
      getClass: () => MyDataController,
      switchToHttp: () => ({ getRequest: () => ({ user: { id: accountId } }) }),
    }) as unknown as ExecutionContext;

  const novo = () => {
    let agora = 1_000_000;
    const guard = new AccountRateLimitGuard(new Reflector(), new AccountRateLimiter(() => agora));
    /** Passa quando a cota deixa; a recusa é só a HttpException 429, qualquer outro erro estoura o teste. */
    const pede = (accountId = "ana") => guard.canActivate(contexto(accountId));
    const barrada = (accountId = "ana") =>
      expect(() => guard.canActivate(contexto(accountId))).toThrow(
        expect.objectContaining({ status: 429 }),
      );
    return { pede, barrada, avanca: (ms: number) => (agora += ms) };
  };

  it("deixa 5 cópias por hora e barra a 6ª", () => {
    const { pede, barrada } = novo();

    expect([1, 2, 3, 4, 5].map(() => pede())).toEqual([true, true, true, true, true]);
    barrada();
  });

  it("segue barrada até completar 1 hora e libera depois", () => {
    const { pede, barrada, avanca } = novo();
    for (let i = 0; i < 5; i += 1) pede();

    avanca(HORA - 1);
    barrada();
    avanca(2);
    expect(pede()).toBe(true);
  });

  it("a cota é de cada conta", () => {
    const { pede, barrada } = novo();
    for (let i = 0; i < 5; i += 1) pede("ana");

    barrada("ana");
    expect(pede("bruno")).toBe(true);
  });
});
