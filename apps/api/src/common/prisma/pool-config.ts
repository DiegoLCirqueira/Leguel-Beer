import type { PoolConfig } from "pg";

/**
 * Limites do pool em serverless. A instância congela entre as requisições e o Supavisor derruba conexões
 * ociosas: sem prazos, a primeira consulta depois da inatividade pode ficar presa numa conexão morta.
 * `max` é 3 por instância: várias instâncias serverless somam conexões no pooler, e 3 vale tanto para o
 * modo de transação (porta 6543) quanto para o de sessão (5432). A criação de pedido ocupa 2 conexões
 * (a transação e a leitura de dentro dela): ver `maxConcurrentCreations` e o README, "Pool de conexões".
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

/**
 * Criações de pedido em paralelo por instância: cada uma ocupa 2 conexões (a da transação e a da leitura
 * da Geladeira/cotação lá dentro) e o resto da API precisa de pelo menos 1, então `2 * criações < max`
 * (3 -> 1, 5 -> 2, 10 -> 4). Medido no carga-leve: com `max - 1` criações (max 3 com 2) o pool trava e a
 * criação falha com P2028; com esta conta passa de forma estável.
 */
export function maxConcurrentCreations(max: number): number {
  return Math.max(1, Math.floor((max - 1) / 2));
}
