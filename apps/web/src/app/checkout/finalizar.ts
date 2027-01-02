"use server";

import { chaveDeIdempotenciaSchema, criarPedidoRequestSchema } from "@leguele/shared";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";
import {
  criarEConfirmarPedido,
  type ResultadoDeCriarEConfirmar,
} from "@/lib/pedidos/criar-e-confirmar";

type Entrada = {
  chave: string;
  modo: "entrega" | "retirada";
  enderecoId?: string;
  pagamento: { tipo: "pix" } | { tipo: "boleto" } | { tipo: "cartao"; parcelas: number };
  totalVistoCentavos: number;
  cupom?: string;
};

/**
 * "Finalizar pedido": cria o pedido da Geladeira da conta e confirma o pagamento simulado. O corpo é
 * revalidado aqui com o mesmo contrato da API; dado extra (como o de cartão) é descartado. Nunca lança.
 */
export async function finalizarPedidoAction(entrada: Entrada): Promise<ResultadoDeCriarEConfirmar> {
  const token = await lerTokenDeAcesso();
  if (!token) return { tipo: "sem-sessao" };
  const chave = chaveDeIdempotenciaSchema.safeParse(entrada.chave);
  const corpo = criarPedidoRequestSchema.safeParse(entrada);
  if (!chave.success || !corpo.success) return { tipo: "erro" };
  return criarEConfirmarPedido({ token, chave: chave.data, ...corpo.data });
}
