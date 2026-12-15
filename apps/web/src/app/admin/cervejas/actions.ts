"use server";

import {
  FOTO_TAMANHO_MAXIMO_BYTES,
  criarCervejaSchema,
  editarCervejaSchema,
  type CriarCerveja,
  type EditarCerveja,
} from "@leguele/shared";
import {
  criarCerveja,
  editarCerveja,
  enviarFotoDaCerveja,
  type ResultadoDaFoto,
  type ResultadoDaGravacao,
} from "@/lib/admin/cervejas";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";

export type ResultadoDeCriar =
  { tipo: "ok"; id: string } | Exclude<ResultadoDaGravacao, { tipo: "ok" }>;

/** Cadastro de cerveja: o servidor valida de novo; a API confere o papel e as regras (categoria cheia, nome). */
export async function criarCervejaAction(entrada: unknown): Promise<ResultadoDeCriar> {
  const token = await lerTokenDeAcesso();
  if (!token) return { tipo: "sem-sessao" };
  const dados = criarCervejaSchema.safeParse(entrada);
  if (!dados.success) return { tipo: "erro" };
  const resultado = await criarCerveja(token, dados.data as CriarCerveja);
  return resultado.tipo === "ok" ? { tipo: "ok", id: resultado.cerveja.id } : resultado;
}

/** Edição, inclusive ativar e desativar (não há exclusão). */
export async function editarCervejaAction(
  id: string,
  entrada: unknown,
): Promise<ResultadoDaGravacao> {
  const token = await lerTokenDeAcesso();
  if (!token) return { tipo: "sem-sessao" };
  const dados = editarCervejaSchema.safeParse(entrada);
  if (!dados.success) return { tipo: "erro" };
  return editarCerveja(token, String(id), dados.data as EditarCerveja);
}

/** Recebe o WebP já convertido no navegador e o envia ao armazenamento com a sessão do admin. */
export async function enviarFotoAction(id: string, formulario: FormData): Promise<ResultadoDaFoto> {
  const token = await lerTokenDeAcesso();
  if (!token) return { tipo: "sem-sessao" };
  const arquivo = formulario.get("foto");
  if (!(arquivo instanceof File)) return { tipo: "erro" };
  // Recusa pelo tamanho declarado antes de ler o conteúdo para a memória.
  if (arquivo.size > FOTO_TAMANHO_MAXIMO_BYTES) {
    return { tipo: "recusado", mensagem: "A foto precisa ser um WebP de até 40 KB." };
  }
  const bytes = new Uint8Array(await arquivo.arrayBuffer());
  return enviarFotoDaCerveja(token, String(id), bytes, {
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
  });
}
