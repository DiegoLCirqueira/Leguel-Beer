"use server";

import { lerTokenDeAcesso } from "@/lib/auth/servidor";
import { confirmarPagamento, type ResultadoDaConfirmacao } from "@/lib/pedidos/confirmar-pagamento";

/** "Confirmar pagamento" do detalhe: quem autoriza e confere a posse é a API. */
export async function confirmarPagamentoDoPedidoAction(
  id: string,
): Promise<ResultadoDaConfirmacao> {
  const token = await lerTokenDeAcesso();
  if (!token) return { tipo: "sem-sessao" };
  return confirmarPagamento(token, String(id));
}
