import { buscarCatalogo } from "@/lib/catalogo/buscar";

/** As categorias do catálogo público (só as que têm cerveja ativa), para o seletor do formulário. */
export async function categoriasParaOFormulario(): Promise<{ slug: string; nome: string }[]> {
  const resultado = await buscarCatalogo({ disponiveis: false, ordem: "relevancia" });
  return resultado.ok ? resultado.dados.categorias.map(({ slug, nome }) => ({ slug, nome })) : [];
}
