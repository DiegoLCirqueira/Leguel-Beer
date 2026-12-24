import { describe, expect, it } from "vitest";
import { CheckHealth } from "./check-health.js";
import type { ProjectKeepAlive } from "../../../common/keep-alive/project-keep-alive.js";
import type { DatabaseHealth } from "./database-health.js";

const databaseThat = (up: boolean): DatabaseHealth => ({ isUp: () => Promise.resolve(up) });

describe("CheckHealth", () => {
  it("informa ok quando o banco está no ar", async () => {
    expect(await new CheckHealth(databaseThat(true)).execute()).toEqual({
      status: "ok",
      database: "up",
      version: "local",
    });
  });

  it("informa error quando o banco está fora do ar", async () => {
    expect(await new CheckHealth(databaseThat(false)).execute()).toEqual({
      status: "error",
      database: "down",
      version: "local",
    });
  });

  it("também pede o keep-alive do projeto, junto da consulta ao banco", async () => {
    let pings = 0;
    const keepAlive: ProjectKeepAlive = {
      ping: async () => {
        pings += 1;
      },
    };

    await new CheckHealth(databaseThat(true), () => "local", keepAlive).execute();

    expect(pings).toBe(1);
  });

  it("não deixa o keep-alive mudar nem derrubar o resultado, mesmo se ele falhar", async () => {
    const keepAlive: ProjectKeepAlive = { ping: () => Promise.reject(new Error("fora")) };

    expect(await new CheckHealth(databaseThat(true), () => "abc", keepAlive).execute()).toEqual({
      status: "ok",
      database: "up",
      version: "abc",
    });
    expect(await new CheckHealth(databaseThat(false), () => "abc", keepAlive).execute()).toEqual({
      status: "error",
      database: "down",
      version: "abc",
    });
  });
});
