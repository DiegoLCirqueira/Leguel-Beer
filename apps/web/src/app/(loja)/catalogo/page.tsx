import { catalogoQuerySchema } from "@leguele/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { CatalogoConteudo } from "@/components/catalogo/catalogo-conteudo";
import { CabecalhoDoCatalogo } from "@/components/catalogo/cabecalho-do-catalogo";
import { buscarCatalogo } from "@/lib/catalogo/buscar";
import { MENSAGEM_DE_LIMITE } from "@/lib/limite";
import { paraQueryString } from "@/lib/catalogo/url";
import { metadadosDaPagina } from "@/lib/metadados";

export const metadata: Metadata = metadadosDaPagina({
  titulo: "Catálogo",
  descricao:
    "As cervejas artesanais do projeto Leguelé Beer, com estilo, teor, volume e preço. Filtre por categoria e monte sua Geladeira.",
  caminho: "/catalogo",
});

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Catálogo no servidor: filtros e ordem vêm da URL (valor inválido é ignorado) e a busca é na API. */
export default async function Catalogo({ searchParams }: Props) {
  const pedida = catalogoQuerySchema.parse(await searchParams);
  // A API já ignora categoria desconhecida; a interface também não a mantém (Todas marcada).
  const resultado = await buscarCatalogo(pedida);
  const query =
    resultado.ok && !resultado.dados.categorias.some((c) => c.slug === pedida.categoria)
      ? { ...pedida, categoria: undefined }
      : pedida;
  const queryString = paraQueryString(query);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 pb-6 pt-2">
      <CabecalhoDoCatalogo />
      {resultado.ok ? (
        <CatalogoConteudo query={query} dados={resultado.dados} />
      ) : (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <p role="alert" className="text-texto">
            {resultado.limite ? MENSAGEM_DE_LIMITE : "Não foi possível carregar o catálogo agora."}
          </p>
          <Link
            data-tentar-de-novo
            href={queryString ? `/catalogo?${queryString}` : "/catalogo"}
            className="inline-flex min-h-11 items-center font-semibold text-primaria underline underline-offset-2"
          >
            Tentar de novo
          </Link>
        </div>
      )}
    </main>
  );
}
