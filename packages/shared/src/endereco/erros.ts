/**
 * Códigos de erro de endereço cuja mensagem a API escreve para o cliente (o site a repassa sem
 * reescrever). Os demais códigos de erro de endereço são tratados como falha genérica.
 */
export const CODIGOS_DE_ERRO_DE_ENDERECO = [
  "ADDRESS_LIMIT_REACHED",
  "ADDRESS_NOT_LOCATED",
] as const;
