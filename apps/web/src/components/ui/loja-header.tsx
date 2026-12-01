import { UserRound } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { FolhagensDoTopo, LogoCentral } from "./marca-do-cabecalho";

type Props = { className?: string };

/** Cabeçalho da loja: perfil à esquerda (círculo com contorno lima) e o logo no centro; a Geladeira fica na barra de abas. */
export function LojaHeader({ className }: Props) {
  return (
    <header
      className={cn(
        "relative grid grid-cols-[2.75rem_1fr_2.75rem] items-center px-4 pt-2",
        className,
      )}
    >
      <FolhagensDoTopo />
      <Link
        href="/conta"
        aria-label="Minha conta"
        className="relative flex size-11 items-center justify-center rounded-full border-2 border-primaria text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria"
      >
        <UserRound aria-hidden="true" className="size-6" />
      </Link>
      <div className="relative flex justify-center">
        <LogoCentral />
      </div>
      <div aria-hidden="true" />
    </header>
  );
}
