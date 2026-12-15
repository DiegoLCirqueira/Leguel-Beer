"use server";

import { editarPerfilRequestSchema } from "@leguele/shared";
import { revalidatePath } from "next/cache";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";
import { editarPerfil } from "@/lib/conta/editar-perfil";

export type ResultadoDoSalvarPerfil =
  | { tipo: "ok" }
  | { tipo: "sem-sessao" }
  | { tipo: "invalido"; erros: Record<string, string> }
  | { tipo: "erro" };

/**
 * Salva os dados pessoais da sessão. O servidor valida de novo com o schema da API e só repassa
 * nome, telefone e nascimento: o e-mail, o id e o papel nunca saem do navegador.
 */
export async function salvarDadosPessoaisAction(
  entrada: unknown,
): Promise<ResultadoDoSalvarPerfil> {
  const token = await lerTokenDeAcesso();
  if (!token) return { tipo: "sem-sessao" };
  const bruto = (typeof entrada === "object" && entrada !== null ? entrada : {}) as Record<
    string,
    unknown
  >;
  const lido = editarPerfilRequestSchema.safeParse({
    nome: bruto["nome"],
    telefone: bruto["telefone"],
    dataNascimento: bruto["dataNascimento"],
  });
  if (!lido.success) {
    const erros: Record<string, string> = {};
    for (const problema of lido.error.issues) {
      const campo = String(problema.path[0] ?? "");
      if (campo && !(campo in erros)) erros[campo] = problema.message;
    }
    return { tipo: "invalido", erros };
  }
  const resultado = await editarPerfil(token, lido.data);
  if (resultado.tipo === "sem-sessao") return { tipo: "sem-sessao" };
  if (resultado.tipo !== "ok") return { tipo: "erro" };
  revalidatePath("/conta");
  revalidatePath("/conta/dados-pessoais");
  return { tipo: "ok" };
}
