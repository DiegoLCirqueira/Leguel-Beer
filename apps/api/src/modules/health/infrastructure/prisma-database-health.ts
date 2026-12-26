import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../../common/prisma/prisma.service.js";
import type { DatabaseHealth } from "../application/database-health.js";

/**
 * Prazo do SELECT 1. Em serverless a conexão do pool pode estar morta depois de inatividade e a consulta
 * não volta nunca: sem prazo, o /health pendura até o limite da função em vez de responder 503 rápido.
 * São 6 s, acima dos 5 s de conexão do pool (`connectionTimeoutMillis`): a conexão fria (TLS e
 * autenticação no Supabase, de uma região distante) cabe, e quem estoura primeiro é o pool, com erro real,
 * em vez de o /health cortar uma conexão que ainda estava abrindo.
 */
export const DATABASE_HEALTH_DEADLINE_MS = 6000;
/** Consulta que deu certo, mas levou isto ou mais, também vai para o log. */
export const DATABASE_HEALTH_SLOW_MS = 2000;

export interface HealthLogger {
  warn(message: string, context?: Record<string, unknown>): void;
}

type Outcome = "ok" | "lenta" | "prazo" | "erro";

@Injectable()
export class PrismaDatabaseHealth implements DatabaseHealth {
  /**
   * `instanciaFria` no log = primeiro /health desta instância, não "primeira conexão": uma instância
   * reaproveitada depois de congelar (conexão morta no pool) sai false, e uma instância com o pool já
   * quente por outras rotas sai true no primeiro /health. É só uma pista; confirme pelo horário e pela
   * ociosidade.
   */
  private cold = true;

  constructor(
    private readonly prisma: PrismaService,
    private readonly logger?: HealthLogger,
  ) {}

  async isUp(): Promise<boolean> {
    const startedAt = Date.now();
    const cold = this.cold;
    this.cold = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let errorName: string | undefined;
    const deadline = new Promise<Outcome>((resolve) => {
      timer = setTimeout(() => resolve("prazo"), DATABASE_HEALTH_DEADLINE_MS);
    });
    const query = this.prisma.$queryRaw`SELECT 1`.then(
      (): Outcome => "ok",
      (error: unknown): Outcome => {
        errorName = error instanceof Error ? error.name : "desconhecido";
        return "erro";
      },
    );
    let outcome: Outcome;
    try {
      outcome = await Promise.race([query, deadline]);
    } finally {
      clearTimeout(timer);
    }
    const durationMs = Date.now() - startedAt;
    if (outcome === "ok" && durationMs >= DATABASE_HEALTH_SLOW_MS) outcome = "lenta";
    // Só duração, desfecho e o nome do erro: a mensagem pode trazer dado da conexão.
    if (outcome !== "ok") {
      this.logger?.warn("Consulta do /health lenta ou com falha", {
        desfecho: outcome,
        duracaoMs: durationMs,
        instanciaFria: cold,
        ...(errorName ? { erro: errorName } : {}),
      });
    }
    return outcome === "ok" || outcome === "lenta";
  }
}
