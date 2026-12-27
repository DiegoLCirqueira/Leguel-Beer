"use server";

import { catalogoQuerySchema, type CervejaCard } from "@leguele/shared";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";
import { buscarCatalogo } from "@/lib/catalogo/buscar";
import { confirmarPagamento, type ResultadoDaConfirmacao } from "@/lib/pedidos/confirmar-pagamento";

/** "Confirmar pagamento" do detalhe: quem autoriza e confere a posse é a API. */
export async function confirmarPagamentoDoPedidoAction(
  id: string,
): Promise<ResultadoDaConfirmacao> {
  const token = await lerTokenDeAcesso();
  if (!token) return { tipo: "sem-sessao" };
  return confirmarPagamento(token, String(id));
}

/** Catálogo de hoje (só disponíveis) para a recompra; o catálogo é público, então não pede sessão. */
export async function buscarDisponiveisAction(): Promise<
  { tipo: "ok"; cervejas: CervejaCard[] } | { tipo: "limite" } | { tipo: "erro" }
> {
  const resultado = await buscarCatalogo(catalogoQuerySchema.parse({ disponiveis: "true" }));
  if (resultado.ok) return { tipo: "ok", cervejas: resultado.dados.itens };
  return resultado.limite ? { tipo: "limite" } : { tipo: "erro" };
}
