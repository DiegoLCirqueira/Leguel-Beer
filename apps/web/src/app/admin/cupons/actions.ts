"use server";

import { createCouponSchema } from "@leguele/shared";
import { criarCupom, definirAtivacao, type ResultadoDaGravacao } from "@/lib/admin/cupons";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";

/** Novo cupom: o servidor valida de novo; a API confere o papel e o código repetido. */
export async function criarCupomAction(entrada: unknown): Promise<ResultadoDaGravacao> {
  const token = await lerTokenDeAcesso();
  if (!token) return { tipo: "sem-sessao" };
  const dados = createCouponSchema.safeParse(entrada);
  if (!dados.success) return { tipo: "erro" };
  return criarCupom(token, dados.data);
}

export async function definirAtivacaoAction(
  id: string,
  ativo: unknown,
): Promise<ResultadoDaGravacao> {
  const token = await lerTokenDeAcesso();
  if (!token) return { tipo: "sem-sessao" };
  if (typeof ativo !== "boolean") return { tipo: "erro" };
  return definirAtivacao(token, String(id), ativo);
}
