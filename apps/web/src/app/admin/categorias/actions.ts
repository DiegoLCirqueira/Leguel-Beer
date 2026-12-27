"use server";

import { criarCategoriaSchema, editarCategoriaSchema } from "@leguele/shared";
import {
  apagarCategoria,
  criarCategoria,
  editarCategoria,
  type ResultadoDaGravacao,
  type ResultadoDoApagar,
} from "@/lib/admin/categorias";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";

/** Nova categoria: o servidor valida de novo; a API confere o papel, o nome repetido e gera o slug. */
export async function criarCategoriaAction(entrada: unknown): Promise<ResultadoDaGravacao> {
  const token = await lerTokenDeAcesso();
  if (!token) return { tipo: "sem-sessao" };
  const dados = criarCategoriaSchema.safeParse(entrada);
  if (!dados.success) return { tipo: "erro" };
  return criarCategoria(token, dados.data);
}

/** Muda nome e/ou ordem (o slug nunca muda). */
export async function editarCategoriaAction(
  id: string,
  entrada: unknown,
): Promise<ResultadoDaGravacao> {
  const token = await lerTokenDeAcesso();
  if (!token) return { tipo: "sem-sessao" };
  const dados = editarCategoriaSchema.safeParse(entrada);
  if (!dados.success) return { tipo: "erro" };
  return editarCategoria(token, String(id), dados.data);
}

/** Apaga a categoria; a API recusa (409) se ainda houver cervejas nela, ativas ou não. */
export async function apagarCategoriaAction(id: string): Promise<ResultadoDoApagar> {
  const token = await lerTokenDeAcesso();
  if (!token) return { tipo: "sem-sessao" };
  return apagarCategoria(token, String(id));
}
