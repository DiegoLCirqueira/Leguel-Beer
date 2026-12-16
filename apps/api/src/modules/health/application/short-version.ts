/**
 * Versão no ar: os 7 primeiros caracteres do SHA do commit que a Vercel informa, ou "local" fora
 * dela. Só um SHA hexadecimal passa; qualquer outro texto vira "local", para a resposta pública do
 * /health nunca ecoar o valor de uma variável que não seja o commit.
 */
export function shortVersion(env: Record<string, string | undefined>): string {
  const sha = env["VERCEL_GIT_COMMIT_SHA"];
  return sha !== undefined && /^[0-9a-f]{7,40}$/i.test(sha)
    ? sha.slice(0, 7).toLowerCase()
    : "local";
}
