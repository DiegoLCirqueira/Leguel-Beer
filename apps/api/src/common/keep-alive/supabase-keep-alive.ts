import type { AppLogger } from "../logging/app-logger.js";
import type { ProjectKeepAlive } from "./project-keep-alive.js";

/** Prazo curto por chamada: o keep-alive não pode atrasar o cron. */
const DEFAULT_TIMEOUT_MS = 3000;

/** Dois caminhos do projeto: o da autenticação (GoTrue) e o da API REST (PostgREST, que toca o banco). */
const TARGETS = [
  { alvo: "auth", path: "/auth/v1/health" },
  { alvo: "rest", path: "/rest/v1/" },
] as const;

/**
 * Gera atividade no projeto do Supabase, por fora do Prisma, com a chave pública (anon) que a API já
 * usa no armazenamento das fotos. Só o alvo e o status HTTP vão para o log: nem a chave nem a URL.
 * A eficácia contra a pausa do plano Free é uma HIPÓTESE (o Supabase não documenta quais chamadas
 * contam como atividade) e um projeto já pausado não acorda por aqui.
 */
export class SupabaseKeepAlive implements ProjectKeepAlive {
  constructor(
    private readonly baseUrl: string,
    private readonly anonKey: string,
    private readonly logger: AppLogger,
    private readonly fetchFn: typeof fetch = fetch,
    private readonly timeoutMs: number = DEFAULT_TIMEOUT_MS,
  ) {}

  async ping(): Promise<void> {
    if (!this.baseUrl || !this.anonKey) return;
    const base = this.baseUrl.replace(/\/+$/, "");
    await Promise.all(TARGETS.map(({ alvo, path }) => this.call(alvo, `${base}${path}`)));
  }

  private async call(alvo: string, url: string): Promise<void> {
    try {
      const response = await this.fetchFn(url, {
        method: "GET",
        headers: { apikey: this.anonKey },
        signal: AbortSignal.timeout(this.timeoutMs),
      });
      this.logger.info("Keep-alive do Supabase", { alvo, status: response.status });
    } catch {
      // Sem o erro no log: a mensagem pode carregar a URL ou a chave.
      this.logger.warn("Keep-alive do Supabase sem resposta", { alvo });
    }
  }
}
