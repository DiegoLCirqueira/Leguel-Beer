import type { PoolConfig } from "pg";

/**
 * Limites do pool em serverless. A instância congela entre as requisições e o Supavisor derruba conexões
 * ociosas: sem prazos, a primeira consulta depois da inatividade pode ficar presa numa conexão morta.
 * `max` é 3 por instância: várias instâncias serverless somam conexões no pooler, e 3 vale tanto para o
 * modo de transação (porta 6543) quanto para o de sessão (5432). A criação de pedido deixa 4 transações em
 * paralelo (MAX_CONCURRENT_CREATIONS): a 4ª espera a vaga na fila do pool (ver o README, "Pool de conexões").
 */
export const POOL_LIMITS = {
  connectionTimeoutMillis: 5000,
  query_timeout: 8000,
  keepAlive: true,
  max: 3,
} as const;

/** Configuração do pool a partir do ambiente: só a DATABASE_URL; o acesso em si não muda. */
export function poolConfigFromEnv(env: Record<string, string | undefined>): PoolConfig {
  return { connectionString: env["DATABASE_URL"], ...POOL_LIMITS };
}
