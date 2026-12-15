"use client";

import { formatPriceBRL, type CervejaCard } from "@leguele/shared";
import { Plus, Wine } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useId } from "react";
import { IMAGEM_PADRAO, formatarTeor } from "@/lib/catalogo/formato";
import { cn } from "@/lib/utils";
import { SeloEsgotado } from "./selo-esgotado";
import { Button } from "./button";
import { seloDaCategoria } from "./selo-da-categoria";

export type CardCervejaProps = {
  cerveja: CervejaCard;
  aoAdicionar?: () => void;
  className?: string;
};

/** Card de cerveja do catálogo (design do Diego): garrafa à esquerda; estilo, nome, descrição, volume | teor e preço com "+". */
export function CardCerveja({ cerveja, aoAdicionar, className }: CardCervejaProps) {
  const idMotivo = useId();
  const {
    nome,
    estilo,
    categoria,
    descricao,
    teorAlcoolico,
    volumeMl,
    precoCentavos,
    imagemUrl,
    esgotada,
  } = cerveja;
  const podeAdicionar = Boolean(aoAdicionar) && !esgotada;
  return (
    <article
      className={cn(
        "relative flex flex-col gap-1 overflow-hidden rounded-3xl border border-borda bg-gradient-to-br from-superficie-elevada to-superficie p-2 text-texto",
        className,
      )}
    >
      <div className="flex flex-row gap-2">
        <div className="relative flex w-[34%] shrink-0 items-end justify-center">
          <Image
            src={imagemUrl ?? IMAGEM_PADRAO}
            alt={imagemUrl ? `${nome}, ${estilo}` : ""}
            width={120}
            height={240}
            sizes="96px"
            className="h-36 w-auto max-w-full object-contain"
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          {esgotada ? <SeloEsgotado className="max-w-full self-start px-2 py-0.5 text-xs" /> : null}
          <span
            title={estilo}
            className={cn(
              "inline-block max-w-full self-start truncate rounded-2xl px-2.5 py-0.5 text-[11px] font-semibold leading-tight text-texto-badge min-[390px]:text-xs",
              seloDaCategoria(categoria.slug).fundo,
            )}
          >
            {estilo}
          </span>
          <h3 className="text-base font-semibold leading-tight min-[390px]:text-lg">
            {/* O link cobre o card todo (after:inset-0); o botão Adicionar fica acima dele (z-10). */}
            <Link
              href={`/catalogo/${cerveja.slug}`}
              className="after:absolute after:inset-0 after:rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria"
            >
              {nome}
            </Link>
          </h3>
          {descricao ? (
            <p className="line-clamp-3 text-xs leading-snug text-texto-suave">{descricao}</p>
          ) : null}
          <p className="flex items-start gap-1 text-xs leading-tight text-texto-suave">
            <Wine aria-hidden="true" className="hidden size-3.5 shrink-0 min-[412px]:block" />
            <span>{`${volumeMl} ml | ${formatarTeor(teorAlcoolico)}% Vol.`}</span>
          </p>
        </div>
      </div>
      <div className="mt-auto flex items-center justify-between gap-1">
        <p className="text-xl font-bold text-primaria">{formatPriceBRL(precoCentavos)}</p>
        <Button
          className="relative z-10 size-11 shrink-0 px-0"
          disabled={!podeAdicionar}
          onClick={aoAdicionar}
          aria-describedby={podeAdicionar ? undefined : idMotivo}
          iconLeft={<Plus aria-hidden="true" className="size-6" />}
        >
          <span className="sr-only">Adicionar</span>
        </Button>
      </div>
      {podeAdicionar ? null : (
        <span id={idMotivo} className="sr-only">
          {esgotada ? "Cerveja esgotada." : "A Geladeira ainda não está disponível."}
        </span>
      )}
    </article>
  );
}
