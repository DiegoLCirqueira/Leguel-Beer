"use client";

import { Boxes, ClipboardCheck, Gauge, Beer, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ABAS: { href: string; rotulo: string; Icone: LucideIcon }[] = [
  { href: "/admin", rotulo: "Resumo", Icone: Gauge },
  { href: "/admin/cervejas", rotulo: "Produtos", Icone: Beer },
  { href: "/admin/estoque", rotulo: "Estoque", Icone: Boxes },
  { href: "/admin/pedidos", rotulo: "Pedidos", Icone: ClipboardCheck },
];

/** As abas do Painel: Resumo só é a atual em /admin exato; as outras valem também nas subpáginas. */
export function AbasDoAdmin() {
  const caminho = usePathname();
  return (
    <nav aria-label="Painel do admin">
      <ul className="grid grid-cols-4 gap-1 rounded-2xl border-2 border-primaria/70 bg-superficie/60 p-1">
        {ABAS.map(({ href, rotulo, Icone }) => {
          const atual = href === "/admin" ? caminho === href : caminho.startsWith(href);
          return (
            <li key={href} className="min-w-0">
              <Link
                href={href}
                {...(atual ? { "aria-current": "page" as const } : {})}
                className={cn(
                  "flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-xs font-semibold min-[360px]:flex-row min-[360px]:gap-1.5 min-[360px]:text-sm",
                  atual ? "bg-primaria text-fundo" : "text-texto",
                )}
              >
                <Icone aria-hidden="true" className="size-5 shrink-0" />
                <span className="truncate">{rotulo}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
