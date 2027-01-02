import { catalogoQuerySchema } from "@leguele/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { BannerDoCatalogo } from "@/components/catalogo/banner-do-catalogo";
import { CatalogoConteudo } from "@/components/catalogo/catalogo-conteudo";
import { BuscaDoCatalogo } from "@/components/catalogo/busca-do-catalogo";
import { CabecalhoDoCatalogo } from "@/components/catalogo/cabecalho-do-catalogo";
import { buscarCatalogo } from "@/lib/catalogo/buscar";
import { MENSAGEM_DE_LIMITE } from "@/lib/limite";
import { paraQueryString } from "@/lib/catalogo/url";
import { metadadosDaPagina } from "@/lib/metadados";

const DESCRICAO =
  "As cervejas artesanais do projeto Leguelé Beer, com estilo, teor, volume e preço. Filtre por categoria e monte sua Geladeira.";

/** Com busca na URL a página não entra em buscadores (o termo é da pessoa, não do catálogo). */
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { busca } = catalogoQuerySchema.parse(await searchParams);
  return metadadosDaPagina({
    titulo: "Catálogo",
    descricao: DESCRICAO,
    caminho: "/catalogo",
    indexar: !busca,
  });
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Catálogo no servidor: filtros e ordem vêm da URL (valor inválido é ignorado) e a busca é na API. */
export default async function Catalogo({ searchParams }: Props) {
  const parametros = await searchParams;
  const pedida = catalogoQuerySchema.parse(parametros);
  // Menos de 2 letras a API ignora; a tela mantém o texto e avisa.
  const bruto = Array.isArray(parametros.busca) ? parametros.busca[0] : parametros.busca;
  const termoCurto = !pedida.busca && bruto?.trim().length === 1 ? bruto.trim() : undefined;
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
      <BannerDoCatalogo />
      <BuscaDoCatalogo query={query} {...(termoCurto ? { termoCurto } : {})} />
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
