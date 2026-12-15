import type { CervejaDoAdmin, ItemDoEstoque } from "@leguele/shared";

export type ProdutoDoResumo = {
  id: string;
  nome: string;
  estilo: string;
  volumeMl: number;
  precoCentavos: number;
  imagemUrl: string | null;
  categoriaSlug: string;
  /** A quantidade disponível (físico menos reservado), só leitura. */
  disponivel: number;
  baixo: boolean;
};

const LINHAS_DO_RESUMO = 3;

/**
 * As 3 primeiras do estoque (a API manda as com "Baixo" primeiro e depois por nome) com os dados da
 * cerveja. Item sem cerveja ativa na lista é pulado.
 */
export function montarProdutosDoResumo(
  itens: ItemDoEstoque[],
  cervejas: CervejaDoAdmin[],
): ProdutoDoResumo[] {
  const porId = new Map(cervejas.map((c) => [c.id, c]));
  const linhas: ProdutoDoResumo[] = [];
  for (const item of itens) {
    const cerveja = porId.get(item.cervejaId);
    if (!cerveja) continue;
    linhas.push({
      id: cerveja.id,
      nome: cerveja.nome,
      estilo: cerveja.estilo,
      volumeMl: cerveja.volumeMl,
      precoCentavos: cerveja.precoCentavos,
      imagemUrl: cerveja.imagemUrl,
      categoriaSlug: cerveja.categoria.slug,
      disponivel: item.disponivel,
      baixo: item.baixo,
    });
    if (linhas.length === LINHAS_DO_RESUMO) break;
  }
  return linhas;
}
