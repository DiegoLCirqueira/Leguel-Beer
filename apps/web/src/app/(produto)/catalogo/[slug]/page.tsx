import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ProdutoConteudo } from "@/components/produto/produto-conteudo";
import { SugestoesDoMesmoEstilo } from "@/components/produto/sugestoes-do-mesmo-estilo";
import { CervejaNaoEncontrada } from "@/components/ui";
import { buscarCerveja } from "@/lib/catalogo/cerveja";
import { buscarFreteGratisMinimo } from "@/lib/entrega/frete-gratis";
import { MENSAGEM_DE_LIMITE } from "@/lib/limite";
import { DESCRICAO_DO_SITE, metadadosDaPagina } from "@/lib/metadados";

type Props = { params: Promise<{ slug: string }> };

/** Título, descrição e foto da cerveja; a que não existe fica fora dos buscadores. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const resultado = await buscarCerveja(slug);
  const caminho = `/catalogo/${encodeURIComponent(slug)}`;
  if (resultado.tipo !== "ok") {
    return metadadosDaPagina({
      titulo: resultado.tipo === "nao-encontrada" ? "Cerveja não encontrada" : "Cerveja",
      descricao: DESCRICAO_DO_SITE,
      caminho,
      indexar: false,
    });
  }
  const { cerveja } = resultado;
  const teor = String(cerveja.teorAlcoolico).replace(".", ",");
  return metadadosDaPagina({
    titulo: cerveja.nome,
    descricao:
      cerveja.descricao ??
      `${cerveja.nome}: ${cerveja.estilo}, ${teor}% de álcool, ${cerveja.volumeMl} ml.`,
    caminho,
    ...(cerveja.imagemUrl ? { imagem: cerveja.imagemUrl } : {}),
  });
}

/** Página de produto no servidor: a busca é na API; 404 vira "Cerveja não encontrada". */
export default async function Produto({ params }: Props) {
  const { slug } = await params;
  // Em paralelo: a linha do frete grátis (prazo curto, nunca lança) não espera a cerveja nem a atrasa.
  const [resultado, freteGratisMinimoCentavos] = await Promise.all([
    buscarCerveja(slug),
    buscarFreteGratisMinimo(),
  ]);

  if (resultado.tipo === "nao-encontrada") {
    return (
      <main className="flex flex-1 flex-col">
        <CervejaNaoEncontrada />
      </main>
    );
  }
  if (resultado.tipo === "erro" || resultado.tipo === "limite") {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-10">
        <div className="flex flex-col items-center gap-3 text-center">
          <p role="alert" className="text-texto">
            {resultado.tipo === "limite"
              ? MENSAGEM_DE_LIMITE
              : "Não foi possível carregar a cerveja agora."}
          </p>
          <Link
            data-tentar-de-novo
            href={`/catalogo/${encodeURIComponent(slug)}`}
            className="inline-flex min-h-11 items-center font-semibold text-primaria underline underline-offset-2"
          >
            Tentar de novo
          </Link>
        </div>
      </main>
    );
  }
  const { cerveja } = resultado;
  return (
    <ProdutoConteudo
      cerveja={cerveja}
      freteGratisMinimoCentavos={freteGratisMinimoCentavos}
      sugestoes={
        // Suspense: a ficha aparece já; as sugestões chegam depois (ou nunca, se a API falhar).
        <Suspense fallback={null}>
          <SugestoesDoMesmoEstilo categoria={cerveja.categoria.slug} slugAtual={cerveja.slug} />
        </Suspense>
      }
    />
  );
}
