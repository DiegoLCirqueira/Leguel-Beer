import Image from "next/image";
import Link from "next/link";

/** Folhagens de lúpulo decorativas nos cantos superiores: escondidas do leitor de tela e sem tomar o toque. */
export function FolhagensDoTopo() {
  return (
    <>
      <Image
        src="/loja/folhagem-topo-esquerda.webp"
        alt=""
        width={360}
        height={301}
        sizes="96px"
        className="pointer-events-none absolute left-0 top-0 w-24 select-none"
      />
      <Image
        src="/loja/folhagem-topo-direita.webp"
        alt=""
        width={360}
        height={352}
        sizes="96px"
        className="pointer-events-none absolute right-0 top-0 w-24 select-none"
      />
    </>
  );
}

/** Logo no centro do cabeçalho; leva à home. */
export function LogoCentral() {
  return (
    <Link
      href="/"
      aria-label="Leguelé Beer, início"
      className="flex min-h-11 items-center justify-center rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria"
    >
      <Image
        src="/acesso/logo-nome.webp"
        alt=""
        width={507}
        height={492}
        sizes="72px"
        priority
        className="w-[72px]"
      />
    </Link>
  );
}
