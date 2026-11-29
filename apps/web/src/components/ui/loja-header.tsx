import { UserRound } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { LinkGeladeira } from "./link-geladeira";
import { FolhagensDoTopo, LogoCentral } from "./marca-do-cabecalho";

type Props = { count?: number; className?: string };

/** Cabeçalho da loja: conta à esquerda, logo no centro e a Geladeira com o contador à direita (alvos de 44 px). */
export function LojaHeader({ count, className }: Props) {
  return (
    <header
      className={cn(
        "relative grid min-h-[70px] grid-cols-[2.75rem_1fr_2.75rem] items-center px-4 pt-2",
        className,
      )}
    >
      <FolhagensDoTopo />
      <Link
        href="/conta"
        aria-label="Minha conta"
        className="relative flex size-11 items-center justify-center rounded-full text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria"
      >
        <UserRound aria-hidden="true" className="size-7" />
      </Link>
      <div className="relative flex justify-center">
        <LogoCentral />
      </div>
      <LinkGeladeira count={count} />
    </header>
  );
}
