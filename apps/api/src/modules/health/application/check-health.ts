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
  ) {}

  async execute(): Promise<HealthReport> {
    const up = await this.database.isUp();
    const version = this.version();
    return up
      ? { status: "ok", database: "up", version }
      : { status: "error", database: "down", version };
  }
}
