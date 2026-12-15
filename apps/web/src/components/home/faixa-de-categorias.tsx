"use client";

import { useRouter } from "next/navigation";
import { CategoryChips, IconeDaCategoria } from "@/components/ui";
import { naOrdemDosChips, rotuloDoChip } from "@/lib/catalogo/ordem-dos-chips";

const TODAS = "todas";

type Props = { categorias: { slug: string; nome: string; quantidade: number }[] };

/** Faixa de categorias da home: os mesmos chips do catálogo; tocar abre `/catalogo` com a categoria. */
export function FaixaDeCategorias({ categorias }: Props) {
  const router = useRouter();
  const comCerveja = categorias.filter((c) => c.quantidade > 0);
  if (comCerveja.length === 0) return null;
  const chips = [
    { id: TODAS, label: "Todas", icon: <IconeDaCategoria slug={TODAS} /> },
    ...naOrdemDosChips(comCerveja).map((c) => ({
      id: c.slug,
      label: rotuloDoChip(c),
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
