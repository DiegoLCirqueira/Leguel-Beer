import Image from "next/image";
import type { ItemLocal } from "@/lib/geladeira/estado";
import { PROPORCAO_DA_MOLDURA } from "@/lib/geladeira/geometria";
import { cn } from "@/lib/utils";
import {
  IMAGEM_DA_MOLDURA,
  PrateleiraDaGeladeira,
  type PrateleiraDaGeladeiraProps,
} from "./prateleira-da-geladeira";

export type MolduraDaGeladeiraProps = {
  itens: ItemLocal[];
  className?: string;
  /** A conta não respondeu: o que se vê pode estar velho, então aparece esmaecido. */
  desatualizada?: boolean;
  /** Toque numa garrafa fantasma (abre a lista de adicionar da categoria). */
  aoAdicionar?: PrateleiraDaGeladeiraProps["aoAdicionar"];
};

/** As 4 prateleiras da moldura, de cima para baixo (a ordem das categorias do catálogo do MVP). */
export const PRATELEIRAS = [
  { slug: "ipa", nome: "IPA" },
  { slug: "frutas", nome: "Frutas" },
  { slug: "malt", nome: "Malt" },
  { slug: "lager", nome: "Lager" },
] as const;

/** A geladeira de 4 prateleiras, uma por categoria, com a proporção `PROPORCAO_DA_MOLDURA`. */
export function MolduraDaGeladeira({
  itens,
  className,
  desatualizada,
  aoAdicionar,
}: MolduraDaGeladeiraProps) {
  return (
    <div
      data-moldura=""
      data-desatualizada={desatualizada ? "" : undefined}
      className={cn(
        "@container relative overflow-hidden",
        desatualizada && "opacity-80",
        className,
      )}
      style={{
        aspectRatio: String(PROPORCAO_DA_MOLDURA),
        backgroundImage: `url(${IMAGEM_DA_MOLDURA})`,
        backgroundSize: "100% 100%",
      }}
    >
      {PRATELEIRAS.map((categoria, indice) => (
        <PrateleiraDaGeladeira
          key={categoria.slug}
          indice={indice}
          aoAdicionar={aoAdicionar}
          categoria={categoria}
          itens={itens.filter((i) => i.cerveja.categoria.slug === categoria.slug)}
        />
      ))}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-[53.3%] top-[89.2%] z-45 w-[70%] text-center font-titulo text-[10cqw] leading-none text-primaria"
        style={{
          // Mesmo plano do painel inferior da arte (vista em perspectiva): sobe ~2° para a direita e
          // encurta um pouco o lado mais longe, como o painel.
          transform: "translate(-50%, -50%) perspective(80cqw) rotateY(4deg) skewY(-2.1deg)",
          // Profundidade: extrusão nítida (camadas deslocadas, sem desfoque) que descola o neon do
          // painel, a sombra projetada e, por cima, o brilho.
          textShadow: [
            "0.03em 0.03em 0 color-mix(in oklab, var(--color-primaria) 55%, var(--color-fundo))",
            "0.06em 0.06em 0 color-mix(in oklab, var(--color-primaria) 30%, var(--color-fundo))",
            "0.1em 0.1em 0.05em var(--color-sombra)",
            "0 0 0.15em color-mix(in oklab, var(--color-primaria) 80%, transparent)",
            "0 0 0.5em color-mix(in oklab, var(--color-primaria) 45%, transparent)",
          ].join(", "),
        }}
      >
        Leguelé Beer
      </span>
      <Image
        src="/loja/folhagem-topo-esquerda.webp"
        alt=""
        aria-hidden="true"
        width={360}
        height={301}
        sizes="60px"
        className="pointer-events-none absolute left-[11%] top-[84.5%] z-45 w-[13%] -rotate-12"
      />
      <Image
        src="/loja/folhagem-topo-direita.webp"
        alt=""
        aria-hidden="true"
        width={360}
        height={352}
        sizes="60px"
        className="pointer-events-none absolute right-[11%] top-[84.5%] z-45 w-[13%] rotate-12"
      />
    </div>
  );
}
