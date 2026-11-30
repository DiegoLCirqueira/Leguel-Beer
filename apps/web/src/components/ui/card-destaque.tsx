"use client";

import { formatPriceBRL, type CervejaCard } from "@leguele/shared";
import { Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { IMAGEM_PADRAO } from "@/lib/catalogo/formato";
import { cn } from "@/lib/utils";
import { SeloEsgotado } from "./selo-esgotado";

export type CardDestaqueProps = {
  cerveja: CervejaCard;
  aoAdicionar?: () => void;
  className?: string;
};

/** Card de destaque da home: luz atrás da garrafa, nome, "Estilo · volume", preço e o "+" de adicionar. */
export function CardDestaque({ cerveja, aoAdicionar, className }: CardDestaqueProps) {
  const { nome, estilo, volumeMl, precoCentavos, imagemUrl, esgotada } = cerveja;
  return (
    <article
      className={cn(
        "relative flex flex-col overflow-hidden rounded-3xl border border-borda bg-superficie text-texto",
        className,
      )}
    >
      <div
        className="relative flex h-44 items-end justify-center"
        style={{
          background:
            "radial-gradient(ellipse at 50% 45%, color-mix(in oklab, var(--color-aviso) 40%, transparent), transparent 70%)",
        }}
      >
        {esgotada ? <SeloEsgotado className="absolute right-2 top-2" /> : null}
        <Image
          src={imagemUrl ?? IMAGEM_PADRAO}
          alt={imagemUrl ? `${nome}, ${estilo}` : ""}
          width={160}
          height={160}
          sizes="160px"
          className="h-40 w-auto object-contain"
        />
      </div>
      <div className="relative flex flex-col gap-0.5 p-3 pr-14">
        <h3 className="text-lg font-semibold leading-tight">
          <Link
            href={`/catalogo/${cerveja.slug}`}
            className="after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria"
          >
            {nome}
          </Link>
        </h3>
        <p className="text-sm text-texto-suave">{`${estilo} · ${volumeMl} ml`}</p>
        <p className="text-xl font-bold text-primaria">{formatPriceBRL(precoCentavos)}</p>
        <button
          type="button"
          aria-label={`Adicionar ${nome}`}
          disabled={!aoAdicionar || esgotada}
          onClick={aoAdicionar}
          className="absolute bottom-3 right-3 z-10 flex size-11 items-center justify-center rounded-full bg-primaria text-texto-na-primaria focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria disabled:opacity-50"
        >
          <Plus aria-hidden="true" className="size-6" />
        </button>
      </div>
    </article>
  );
}
