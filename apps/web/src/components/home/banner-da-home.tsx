import Image, { getImageProps } from "next/image";
import Link from "next/link";

/**
 * Banner estático da home (LB-32): a arte do catálogo, inteira como link para /catalogo.
 * Sem texto sobre a arte, sem rotação e sem script. Mantém a arte mobile em 4:5 e usa a arte horizontal
 * em 5:2 a partir do breakpoint md, cortando sem esticar para manter as garrafas em evidência.
 */
export function BannerDaHome() {
  const alt = "Ver o catálogo da Leguelé Beer";
  const sizes = "(min-width: 448px) 416px, calc(100vw - 32px)";
  const { props: desktop } = getImageProps({
    src: "/home/banner-catalogo-desktop.webp",
    alt,
    fill: true,
    sizes,
  });

  return (
    <Link
      href="/catalogo"
      className="relative block aspect-[4/5] w-full shrink-0 overflow-hidden rounded-3xl border border-primaria/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria md:aspect-[5/2]"
    >
      <picture className="absolute inset-0">
        <source media="(min-width: 768px)" srcSet={desktop.srcSet} sizes={sizes} />
        <Image
          src="/home/banner-catalogo.webp"
          alt={alt}
          fill
          sizes={sizes}
          className="object-cover object-center md:object-[center_70%]"
        />
      </picture>
    </Link>
  );
}
