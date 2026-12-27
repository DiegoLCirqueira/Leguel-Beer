"use client";

import type { CatalogoQuery, CatalogoResponse, OrdemDoCatalogo } from "@leguele/shared";
import { ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId } from "react";
import { GradeDeCervejas } from "@/components/geladeira/grade-de-cervejas";
import { Button, CategoryChips } from "@/components/ui";
import { naOrdemDosChips, rotuloDoChip } from "@/lib/catalogo/ordem-dos-chips";
import { contarFiltros, paraQueryString } from "@/lib/catalogo/url";

const TODAS = "todas";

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
    ...naOrdemDosChips(categorias).map((c) => ({ id: c.slug, label: rotuloDoChip(c) })),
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
        <div className="flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 text-sm text-texto min-[360px]:text-base">
          <label htmlFor={idOrdem}>Ordenar por:</label>
          <span className="relative max-w-full">
            <select
              id={idOrdem}
              value={query.ordem}
              onChange={(e) => ir({ ...query, ordem: e.target.value as OrdemDoCatalogo })}
              className="min-h-11 w-full appearance-none rounded-full border border-primaria bg-transparent py-1 pl-3 pr-9 text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria"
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
      {query.busca && itens.length === 0 ? (
        <div>
          <Button size="sm" variant="ghost" onClick={() => ir({ ...query, busca: undefined })}>
            Limpar busca
          </Button>
        </div>
      ) : null}
      {filtroOculto ? (
        <div>
          <Button size="sm" variant="ghost" onClick={() => router.push("/catalogo")}>
            Limpar filtros
          </Button>
        </div>
      ) : null}
      {itens.length === 0 ? (
        <p className="py-8 text-center text-texto">
          {query.busca
            ? `Nenhuma cerveja para “${query.busca}”.`
            : "Nenhuma cerveja encontrada com esses filtros."}
        </p>
      ) : (
        <GradeDeCervejas itens={itens} />
      )}
    </div>
  );
}
