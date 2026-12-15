"use server";

import { ajusteDeEstoqueSchema } from "@leguele/shared";
import { ajustarEstoque, type ResultadoDoAjuste } from "@/lib/admin/estoque";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";

/** Ajuste de estoque do admin: o servidor valida de novo e a API confere o papel e as regras. */
export async function ajustarEstoqueAction(
  cervejaId: string,
  entrada: unknown,
): Promise<ResultadoDoAjuste> {
  const token = await lerTokenDeAcesso();
  if (!token) return { tipo: "sem-sessao" };
  const ajuste = ajusteDeEstoqueSchema.safeParse(entrada);
  if (!ajuste.success) return { tipo: "erro" };
  return ajustarEstoque(token, String(cervejaId), ajuste.data);
}
