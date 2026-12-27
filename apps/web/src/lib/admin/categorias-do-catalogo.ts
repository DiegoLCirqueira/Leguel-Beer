import { buscarCategorias } from "@/lib/admin/categorias";

/**
 * As categorias do cadastro (inclusive as sem cerveja), para o seletor do formulário de cerveja.
 * `falhou` deixa a tela avisar em vez de mostrar um seletor vazio sem explicação.
 */
export async function categoriasParaOFormulario(
  token: string,
): Promise<{ categorias: { slug: string; nome: string }[]; falhou: boolean }> {
  const resultado = await buscarCategorias(token);
  if (resultado.tipo !== "ok") return { categorias: [], falhou: true };
  return {
    categorias: resultado.categorias.map(({ slug, nome }) => ({ slug, nome })),
    falhou: false,
  };
}
