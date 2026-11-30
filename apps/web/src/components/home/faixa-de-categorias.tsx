"use client";

import { useRouter } from "next/navigation";
import { CategoryChips, IconeDaCategoria } from "@/components/ui";

const TODAS = "todas";

type Props = { categorias: { slug: string; nome: string; quantidade: number }[] };

/** Faixa de categorias da home: os mesmos chips do catálogo; tocar abre `/catalogo` com a categoria. */
export function FaixaDeCategorias({ categorias }: Props) {
  const router = useRouter();
  const comCerveja = categorias.filter((c) => c.quantidade > 0);
  if (comCerveja.length === 0) return null;
  // Ordem do design: IPA, Malt, Frutas, Lager; o rótulo da API ("IPAs") vira "IPA".
  const ordem = ["ipa", "malt", "frutas", "lager"];
  const posicao = (slug: string) => (ordem.includes(slug) ? ordem.indexOf(slug) : ordem.length);
  const chips = [
    { id: TODAS, label: "Todas", icon: <IconeDaCategoria slug={TODAS} /> },
    ...[...comCerveja]
      .sort((x, y) => posicao(x.slug) - posicao(y.slug))
      .map((c) => ({
        id: c.slug,
        label: c.slug === "ipa" ? "IPA" : c.nome,
        icon: <IconeDaCategoria slug={c.slug} />,
      })),
  ];

  return (
    <nav aria-label="Categorias" className="w-full">
      <CategoryChips
        items={chips}
        value={TODAS}
        onChange={(id) =>
          router.push(id === TODAS ? "/catalogo" : `/catalogo?categoria=${encodeURIComponent(id)}`)
        }
      />
    </nav>
  );
}
