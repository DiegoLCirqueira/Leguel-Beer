import { formatPriceBRL } from "@leguele/shared";
import { AlertTriangle, ChevronRight, Minus, MoreVertical, Plus } from "lucide-react";
import Link from "next/link";
import { ImagemDaGarrafa, buttonVariants } from "@/components/ui";
import type { ProdutoDoResumo } from "@/lib/admin/produtos-do-resumo";

const PASSO =
  "inline-flex size-11 items-center justify-center rounded-full border-2 border-primaria/70 text-primaria";

/** "Produtos" do Resumo: 3 linhas (Baixo primeiro) com ajuste rápido e menu, e o "+ Novo produto". */
export function ProdutosDoResumo({ linhas }: { linhas: ProdutoDoResumo[] }) {
  return (
    <section aria-labelledby="resumo-produtos" className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 id="resumo-produtos" className="text-lg font-bold">
          Produtos
        </h2>
        <Link
          href="/admin/cervejas"
          className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primaria"
        >
          Ver todos
          <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
      {linhas.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {linhas.map((p) => (
            <li
              key={p.id}
              className="flex items-center gap-2 rounded-2xl border-2 border-primaria/70 bg-superficie/60 p-2"
            >
              <div className="relative h-14 w-9 shrink-0">
                <ImagemDaGarrafa imagemUrl={p.imagemUrl} categoriaSlug={p.categoriaSlug} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="break-words font-bold leading-tight">{p.nome}</p>
                <p className="text-xs text-texto-suave">{`${p.estilo} • ${p.volumeMl} ml`}</p>
                <p className="text-sm font-semibold text-primaria">
                  {formatPriceBRL(p.precoCentavos)}
                </p>
                <p className="flex items-center gap-1.5 text-xs">
                  <span>{`Estoque: ${p.disponivel} un`}</span>
                  {p.baixo ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-aviso/70 bg-aviso/15 px-1.5 font-semibold text-aviso">
                      <AlertTriangle aria-hidden="true" className="size-3" />
                      Baixo
                    </span>
                  ) : null}
                </p>
              </div>
              <div
                role="group"
                aria-label={`Ajustar o estoque de ${p.nome}`}
                className="flex shrink-0 items-center gap-1"
              >
                <Link
                  href={`/admin/estoque/${p.id}?tipo=perda&quantidade=1`}
                  aria-label={`Registrar perda de 1 unidade de ${p.nome}`}
                  className={PASSO}
                >
                  <Minus aria-hidden="true" className="size-4" />
                </Link>
                <span className="min-w-6 text-center font-bold">{p.disponivel}</span>
                <Link
                  href={`/admin/estoque/${p.id}?tipo=entrada&quantidade=1`}
                  aria-label={`Registrar entrada de 1 unidade de ${p.nome}`}
                  className={PASSO}
                >
                  <Plus aria-hidden="true" className="size-4" />
                </Link>
              </div>
              <details role="group" aria-label={`Mais ações de ${p.nome}`} className="relative">
                <summary
                  aria-label={`Abrir o menu de ${p.nome}`}
                  className="flex size-11 cursor-pointer list-none items-center justify-center rounded-full text-primaria [&::-webkit-details-marker]:hidden"
                >
                  <MoreVertical aria-hidden="true" className="size-5" />
                </summary>
                <div className="absolute right-0 z-10 mt-1 flex w-52 flex-col rounded-xl border-2 border-primaria/70 bg-fundo p-1 shadow-lg">
                  <Link
                    href={`/admin/cervejas/${p.id}`}
                    className="flex min-h-11 items-center rounded-lg px-3 font-semibold"
                  >
                    Editar
                  </Link>
                  <Link
                    href={`/admin/estoque/${p.id}`}
                    className="flex min-h-11 items-center rounded-lg px-3 font-semibold"
                  >
                    Histórico de estoque
                  </Link>
                  <Link
                    href={`/admin/cervejas/${p.id}`}
                    className="flex min-h-11 items-center rounded-lg px-3 font-semibold"
                  >
                    Desativar
                  </Link>
                </div>
              </details>
            </li>
          ))}
        </ul>
      ) : null}
      <Link href="/admin/cervejas/nova" className={buttonVariants({ variant: "primary" })}>
        <Plus aria-hidden="true" className="size-5" />
        Novo produto
      </Link>
    </section>
  );
}
