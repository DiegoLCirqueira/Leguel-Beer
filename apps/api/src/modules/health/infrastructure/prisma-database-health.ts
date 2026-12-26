import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../../common/prisma/prisma.service.js";
import type { DatabaseHealth } from "../application/database-health.js";

/**
 * Prazo do SELECT 1. Em serverless a conexão do pool pode estar morta depois de inatividade e a consulta
 * não volta nunca: sem prazo, o /health pendura até o limite da função em vez de responder 503 rápido.
 */
export const DATABASE_HEALTH_DEADLINE_MS = 4000;

@Injectable()
export class PrismaDatabaseHealth implements DatabaseHealth {
  constructor(private readonly prisma: PrismaService) {}

  async isUp(): Promise<boolean> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const deadline = new Promise<boolean>((resolve) => {
      timer = setTimeout(() => resolve(false), DATABASE_HEALTH_DEADLINE_MS);
    });
    const query = this.prisma.$queryRaw`SELECT 1`.then(
      () => true,
      () => false,
    );
    try {
      return await Promise.race([query, deadline]);
    } finally {
      clearTimeout(timer);
    }
  }
}
