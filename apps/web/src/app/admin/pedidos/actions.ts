"use server";

import { cancelarPedidoSchema, statusDoPedidoSchema } from "@leguele/shared";
import {
  ACOES_DO_PEDIDO,
  avancarPedidoDoAdmin,
  cancelarPedidoDoAdmin,
  listarFilaDoAdmin,
  type ResultadoDaAcao,
  type ResultadoDaFila,
} from "@/lib/admin/pedidos";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";

/** "Carregar mais" da fila: a próxima página, com o mesmo filtro (a API confere o papel). */
export async function carregarMaisFilaAction(entrada: {
  status?: string;
  cursor: string;
}): Promise<ResultadoDaFila> {
  const token = await lerTokenDeAcesso();
  if (!token) return { tipo: "sem-sessao" };
  const status = statusDoPedidoSchema.safeParse(entrada.status);
  return listarFilaDoAdmin(token, {
    ...(status.success ? { status: status.data } : {}),
    cursor: String(entrada.cursor).slice(0, 200),
  });
}

/** Avança o pedido (ou confirma o pagamento); a API só aceita a ordem certa e responde 409 no resto. */
export async function avancarPedidoAction(id: string, acao: string): Promise<ResultadoDaAcao> {
  const token = await lerTokenDeAcesso();
  if (!token) return { tipo: "sem-sessao" };
  const valida = ACOES_DO_PEDIDO.find((a) => a === acao);
  if (!valida) return { tipo: "erro" };
  return avancarPedidoDoAdmin(token, String(id), valida);
}

/** Cancela com motivo obrigatório (1 a 120 caracteres). */
export async function cancelarPedidoAction(id: string, motivo: string): Promise<ResultadoDaAcao> {
  const token = await lerTokenDeAcesso();
  if (!token) return { tipo: "sem-sessao" };
  const corpo = cancelarPedidoSchema.safeParse({ motivo });
  if (!corpo.success) return { tipo: "erro" };
  return cancelarPedidoDoAdmin(token, String(id), corpo.data.motivo);
}
