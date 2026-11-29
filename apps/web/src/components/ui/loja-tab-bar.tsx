"use client";

import {
  BottleWine,
  House,
  LayoutGrid,
  Refrigerator,
  ShoppingCart,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ABAS: { href: string; rotulo: string; Icone: LucideIcon; IconeAtivo?: LucideIcon }[] = [
  { href: "/geladeira", rotulo: "Geladeira", Icone: Refrigerator },
  { href: "/", rotulo: "Início", Icone: House },
  { href: "/catalogo", rotulo: "Produto", Icone: LayoutGrid, IconeAtivo: BottleWine },
  { href: "/checkout", rotulo: "Finalizar pedido", Icone: ShoppingCart },
];

const estaNaAba = (caminho: string, href: string) =>
  href === "/" ? caminho === "/" : caminho === href || caminho.startsWith(`${href}/`);

/** Barra inferior da loja: quatro abas com rótulo sempre visível e alvos de pelo menos 44 px. */
export function LojaTabBar({ className }: { className?: string }) {
  const caminho = usePathname();
  return (
    <nav
      aria-label="Principal"
      className={cn(
        "fixed inset-x-0 bottom-0 z-20 border-t border-borda bg-fundo/95 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-sm",
        className,
      )}
    >
      <ul className="mx-auto flex max-w-md">
        {ABAS.map(({ href, rotulo, Icone, IconeAtivo }) => {
          const atual = estaNaAba(caminho, href);
          const IconeDaAba = atual && IconeAtivo ? IconeAtivo : Icone;
          return (
            <li key={href} className="min-w-0 flex-1">
              <Link
                href={href}
                aria-current={atual ? "page" : undefined}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-0.5 px-0.5 text-[clamp(8px,4.4vw,11px)] font-semibold leading-tight focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primaria",
                  atual ? "text-primaria" : "text-texto-suave",
                )}
              >
                <IconeDaAba aria-hidden="true" className="size-6 shrink-0" />
                <span className="text-center">{rotulo}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
