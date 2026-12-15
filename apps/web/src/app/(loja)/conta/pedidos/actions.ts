"use server";

import { statusDoPedidoSchema } from "@leguele/shared";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";
import { listarPedidos, type ResultadoDaListagem } from "@/lib/pedidos/listar";

/** "Carregar mais" de Meus pedidos: a página seguinte da conta da sessão (quem autoriza é a API). */
export async function carregarMaisPedidosAction(entrada: {
  status?: string;
  cursor: string;
}): Promise<ResultadoDaListagem> {
  const token = await lerTokenDeAcesso();
  if (!token) return { tipo: "sem-sessao" };
  const status = statusDoPedidoSchema.safeParse(entrada.status);
  return listarPedidos(token, {
    ...(status.success ? { status: status.data } : {}),
    cursor: String(entrada.cursor).slice(0, 200),
  });
}
