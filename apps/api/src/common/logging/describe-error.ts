/** Só identificadores: letras, dígitos, `_` e `-`, no máximo 60. Qualquer outro texto vira `[omitido]`. */
const SAFE_IDENTIFIER = /^[A-Za-z0-9_-]{1,60}$/;

export function safeIdentifier(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  return SAFE_IDENTIFIER.test(value) ? value : "[omitido]";
}

/**
 * Descrição do erro para o log: só o nome e o código, cada um limitado a um identificador. Nem a
 * mensagem nem a pilha entram, porque as duas carregam texto livre (uma mensagem com quebra de linha
 * imita um quadro de pilha) e podem trazer dado pessoal, como o endereço devolvido por um serviço de
 * mapas ou os valores de uma chamada ao banco.
 */
export function describeForLog(exception: unknown): Record<string, unknown> {
  if (!(exception instanceof Error)) return { type: typeof exception };
  const code = safeIdentifier((exception as { code?: unknown }).code);
  return {
    name: safeIdentifier(exception.name),
    ...(code !== undefined && { code }),
  };
}

/** O mesmo para os logs de falha por pedido (campos `erro` e `codigo`): só o tipo e o código seguros. */
export function describeFailure(error: unknown): { erro: string | undefined; codigo?: string } {
  if (!(error instanceof Error)) return { erro: typeof error };
  const codigo = safeIdentifier((error as { code?: unknown }).code);
  return { erro: safeIdentifier(error.name), ...(codigo !== undefined && { codigo }) };
}
