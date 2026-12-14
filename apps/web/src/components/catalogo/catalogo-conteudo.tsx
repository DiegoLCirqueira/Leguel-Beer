"use client";

import type { CatalogoQuery, CatalogoResponse, OrdemDoCatalogo } from "@leguele/shared";
import { ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId } from "react";
import { GradeDeCervejas } from "@/components/geladeira/grade-de-cervejas";
import { Button, CategoryChips } from "@/components/ui";
import { contarFiltros, paraQueryString } from "@/lib/catalogo/url";

const TODAS = "todas";

/** Ordem dos chips do design; o que não está na lista (categoria nova) vai depois. */
const ORDEM_DOS_CHIPS = ["ipa", "malt", "frutas", "lager"];
const posicao = (slug: string) =>
  ORDEM_DOS_CHIPS.includes(slug) ? ORDEM_DOS_CHIPS.indexOf(slug) : ORDEM_DOS_CHIPS.length;

const ORDENS: { id: OrdemDoCatalogo; rotulo: string }[] = [
  { id: "relevancia", rotulo: "Mais populares" },
  { id: "menor-preco", rotulo: "Menor preço" },
  { id: "maior-preco", rotulo: "Maior preço" },
  { id: "mais-novas", rotulo: "Mais novas" },
];

/** Chips de texto, contagem com "Ordenar por:" e grade de cards (ou o estado vazio). */
export function CatalogoConteudo({
  query,
  dados,
}: {
  query: CatalogoQuery;
  dados: CatalogoResponse;
}) {
  const router = useRouter();
  const idOrdem = useId();
  const { itens, categorias } = dados;
  // A tela só mostra categoria e ordem; teor, IBU, preço e "só disponíveis" vêm só de um link.
  const filtroOculto = contarFiltros(query) > 0;
  const chips = [
    { id: TODAS, label: "Todas" },
    ...[...categorias]
      .sort((x, y) => posicao(x.slug) - posicao(y.slug))
      .map((c) => ({ id: c.slug, label: c.slug === "ipa" ? "IPA" : c.nome })),
  ];

  function ir(proxima: CatalogoQuery) {
    const queryString = paraQueryString(proxima);
    router.push(queryString ? `/catalogo?${queryString}` : "/catalogo");
  }

  return (
    <div className="flex flex-col gap-4">
      <nav aria-label="Categorias">
        <CategoryChips
          variante="pilula"
          items={chips}
          value={query.categoria ?? TODAS}
          onChange={(id) => ir({ ...query, categoria: id === TODAS ? undefined : id })}
        />
      </nav>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h2 className="text-sm font-normal text-texto min-[360px]:text-base">
          {itens.length === 1 ? "1 cerveja encontrada" : `${itens.length} cervejas encontradas`}
        </h2>
        <div className="flex items-center gap-2 text-sm text-texto min-[360px]:text-base">
          <label htmlFor={idOrdem}>Ordenar por:</label>
          <span className="relative">
            <select
              id={idOrdem}
              value={query.ordem}
              onChange={(e) => ir({ ...query, ordem: e.target.value as OrdemDoCatalogo })}
              className="min-h-11 appearance-none rounded-full border border-primaria bg-transparent py-1 pl-3 pr-9 text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria"
            >
              {ORDENS.map((ordem) => (
                <option key={ordem.id} value={ordem.id} className="bg-fundo text-texto">
                  {ordem.rotulo}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-texto"
            />
          </span>
        </div>
      </div>
      {filtroOculto ? (
        <div>
          <Button size="sm" variant="ghost" onClick={() => router.push("/catalogo")}>
            Limpar filtros
          </Button>
        </div>
      ) : null}
      {itens.length === 0 ? (
        <p className="py-8 text-center text-texto">Nenhuma cerveja encontrada com esses filtros.</p>
      ) : (
        <GradeDeCervejas itens={itens} />
      )}
    </div>
  );
}
