"use client";

import { BottleWine, House, LayoutGrid, Refrigerator, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ABAS: { href: string; rotulo: string; Icone: LucideIcon; IconeAtivo?: LucideIcon }[] = [
  { href: "/", rotulo: "Início", Icone: House },
  { href: "/catalogo", rotulo: "Produtos", Icone: LayoutGrid, IconeAtivo: BottleWine },
  { href: "/geladeira", rotulo: "Geladeira", Icone: Refrigerator },
];

// O checkout faz parte do fluxo da Geladeira (Resumo → pagar): a aba dela segue marcada.
const estaNaAba = (caminho: string, href: string) => {
  if (href === "/") return caminho === "/";
  if (href === "/geladeira") {
    return ["/geladeira", "/checkout"].some(
      (base) => caminho === base || caminho.startsWith(`${base}/`),
    );
  }
  return caminho === href || caminho.startsWith(`${href}/`);
};

// O nome começa pelo número, como na spec ("8 cervejas na Geladeira"), e contém o rótulo visível.
const nomeDaGeladeira = (count?: number) =>
  count === undefined
    ? "Geladeira"
    : count === 0
      ? "Geladeira, vazia"
      : `${count} ${count === 1 ? "cerveja" : "cervejas"} na Geladeira`;

type Props = {
  /** Itens na Geladeira: aparece no selo da aba Geladeira; sem número (ou 0) o selo some. */
  count?: number;
  className?: string;
};

/** Barra inferior da loja: pílula flutuante com três abas (Início, Produtos, Geladeira), alvos de 44 px ou mais. */
export function LojaTabBar({ count, className }: Props) {
  const caminho = usePathname();
  return (
    <nav
      aria-label="Principal"
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-0 z-20 px-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.5rem)]",
        className,
      )}
    >
      <ul className="pointer-events-auto mx-auto flex max-w-md items-stretch gap-1 rounded-full border-2 border-primaria bg-fundo/95 p-1 shadow-lg backdrop-blur-sm">
        {ABAS.map(({ href, rotulo, Icone, IconeAtivo }) => {
          const atual = estaNaAba(caminho, href);
          const IconeDaAba = atual && IconeAtivo ? IconeAtivo : Icone;
          const selo = href === "/geladeira" && count ? count : undefined;
          return (
            <li key={href} className="min-w-0 flex-1">
              <Link
                href={href}
                aria-current={atual ? "page" : undefined}
                aria-label={href === "/geladeira" ? nomeDaGeladeira(count) : undefined}
                className={cn(
                  "flex min-h-[3.25rem] flex-col items-center justify-center gap-0.5 rounded-full px-0.5 text-[clamp(8px,3.4vw,12px)] font-semibold leading-tight focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-texto",
                  atual ? "bg-primaria text-texto-na-primaria" : "text-texto-suave",
                )}
              >
                <span className="relative">
                  <IconeDaAba aria-hidden="true" className="size-6 shrink-0" />
                  {selo ? (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute -right-2.5 -top-1.5 flex min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold leading-4",
                        atual
                          ? "bg-texto-na-primaria text-primaria"
                          : "bg-primaria text-texto-na-primaria",
                      )}
                    >
                      {selo}
                    </span>
                  ) : null}
                </span>
                <span className="text-center">{rotulo}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
