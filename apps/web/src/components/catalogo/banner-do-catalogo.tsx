import Image from "next/image";

/**
 * Banner do topo do catálogo (LB-32): só a arte do catálogo, decorativa (alt vazio) e sem link, porque
 * um link para /catalogo apontaria para a própria página. Sem texto sobre a arte, sem rotação, sem script.
 * Proporção fixa 5:2 (a arte é cortada, não esticada) para ocupar pouca altura e não empurrar a busca.
 */
export function BannerDoCatalogo() {
  return (
    <div className="relative aspect-[5/2] w-full shrink-0 overflow-hidden rounded-3xl border border-primaria/30">
      <Image
        src="/home/banner-catalogo.webp"
        alt=""
        fill
        priority
        sizes="(min-width: 448px) 416px, 100vw"
        className="object-cover object-[50%_38%]"
      />
    </div>
  );
}
