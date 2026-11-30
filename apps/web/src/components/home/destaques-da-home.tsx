import type { CervejaCard } from "@leguele/shared";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { CarrosselDeDestaques } from "./carrossel-de-destaques";

/** "Destaques da Leguelé": até 6 cards na ordem da API (esgotadas no fim) e o link "Ver catálogo". Sem destaques, some. */
export function DestaquesDaHome({ itens }: { itens: CervejaCard[] }) {
  if (itens.length === 0) return null;
  return (
    <section
      aria-labelledby="destaques-titulo"
      className="flex min-h-0 w-full flex-[1] flex-col gap-2"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h2 id="destaques-titulo" className="font-titulo text-2xl text-texto">
          Destaques da Leguelé
        </h2>
        <Link
          href="/catalogo"
          className="inline-flex min-h-11 items-center text-sm font-semibold text-primaria"
        >
          Ver catálogo
          <ArrowRight aria-hidden="true" className="ml-1 size-4" />
        </Link>
      </div>
      <CarrosselDeDestaques itens={itens} />
    </section>
  );
}
