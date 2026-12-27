import Image from "next/image";
import Link from "next/link";

/**
 * Banner estático da home (LB-32): a arte do catálogo, inteira como link para /catalogo.
 * Sem texto sobre a arte, sem rotação e sem script. A proporção é fixa (5:2, a arte é cortada, não esticada)
 * para o banner ocupar pouca altura no celular e não empurrar os destaques; o corte mantém as garrafas.
 */
export function BannerDaHome() {
  return (
    <Link
      href="/catalogo"
      className="relative block aspect-[5/2] w-full shrink-0 overflow-hidden rounded-3xl border border-primaria/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria"
    >
      <Image
        src="/home/banner-catalogo.webp"
        alt="Ver o catálogo da Leguelé Beer"
        fill
        sizes="(min-width: 448px) 416px, 100vw"
        className="object-cover object-[50%_38%]"
      />
    </Link>
  );
}
