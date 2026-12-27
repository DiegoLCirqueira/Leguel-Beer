import { buscarCategorias } from "@/lib/admin/categorias";

/** As categorias do cadastro (inclusive as sem cerveja), para o seletor do formulário de cerveja. */
export async function categoriasParaOFormulario(
  token: string,
): Promise<{ slug: string; nome: string }[]> {
  const resultado = await buscarCategorias(token);
  return resultado.tipo === "ok"
    ? resultado.categorias.map(({ slug, nome }) => ({ slug, nome }))
    : [];
}
