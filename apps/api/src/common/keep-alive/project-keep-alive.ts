export const PROJECT_KEEP_ALIVE = Symbol("PROJECT_KEEP_ALIVE");

/**
 * Gera atividade no projeto do Supabase por um caminho que não passa pelo Prisma, para o plano Free
 * não pausá-lo por inatividade. Nunca lança: falha ou demora do Supabase não pode derrubar quem chama.
 */
export interface ProjectKeepAlive {
  ping(): Promise<void>;
}
