import type { ProjectKeepAlive } from "../../../common/keep-alive/project-keep-alive.js";
import type { DatabaseHealth } from "./database-health.js";

export interface HealthReport {
  status: "ok" | "error";
  database: "up" | "down";
  /** SHA curto do commit no ar (ou "local"), para conferir o que foi publicado. */
  version: string;
}

export class CheckHealth {
  constructor(
    private readonly database: DatabaseHealth,
    private readonly version: () => string = () => "local",
    private readonly keepAlive?: ProjectKeepAlive,
  ) {}

  async execute(): Promise<HealthReport> {
    // O keep-alive roda junto da consulta ao banco e nunca muda nem derruba o resultado.
    const [up] = await Promise.all([
      this.database.isUp(),
      this.keepAlive?.ping().catch(() => undefined),
    ]);
    const version = this.version();
    return up
      ? { status: "ok", database: "up", version }
      : { status: "error", database: "down", version };
  }
}
