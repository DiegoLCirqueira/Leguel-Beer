import type { AppLogger } from "../logging/app-logger.js";
import type { ProjectKeepAlive } from "./project-keep-alive.js";

/** Prazo curto: o keep-alive não pode atrasar o /health nem o cron. */
const DEFAULT_TIMEOUT_MS = 3000;

/**
 * Chama `GET /auth/v1/health` do Supabase com a chave pública (anon), a mesma que a API já usa no
 * armazenamento das fotos. Só o status HTTP vai para o log: nem a chave nem a URL.
 */
export class SupabaseAuthKeepAlive implements ProjectKeepAlive {
  constructor(
    private readonly baseUrl: string,
    private readonly anonKey: string,
    private readonly logger: AppLogger,
    private readonly fetchFn: typeof fetch = fetch,
    private readonly timeoutMs: number = DEFAULT_TIMEOUT_MS,
  ) {}

  async ping(): Promise<void> {
    if (!this.baseUrl || !this.anonKey) return;
    try {
      const response = await this.fetchFn(`${this.baseUrl.replace(/\/+$/, "")}/auth/v1/health`, {
        method: "GET",
        headers: { apikey: this.anonKey },
        signal: AbortSignal.timeout(this.timeoutMs),
      });
      this.logger.info("Keep-alive do Supabase", { status: response.status });
    } catch {
      // Sem o erro no log: a mensagem pode carregar a URL ou a chave.
      this.logger.warn("Keep-alive do Supabase sem resposta", {});
    }
  }
}
