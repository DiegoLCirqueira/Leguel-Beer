"use server";

import type { ResultadoDaGravacao } from "@/lib/admin/cupons";

export async function criarCupomAction(entrada: unknown): Promise<ResultadoDaGravacao> {
  void entrada;
  return { tipo: "nao-encontrado" };
}

export async function definirAtivacaoAction(
  id: string,
  ativo: unknown,
): Promise<ResultadoDaGravacao> {
  void [id, ativo];
  return { tipo: "nao-encontrado" };
}
