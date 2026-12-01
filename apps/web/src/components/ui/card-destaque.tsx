"use client";

import { formatPriceBRL, type CervejaCard } from "@leguele/shared";
import { Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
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
  const [pulso, setPulso] = useState(false);
  const timerDoPulso = useRef<ReturnType<typeof setTimeout>>(undefined);
  return (
    <article
      className={cn(
        "relative flex flex-col overflow-hidden rounded-3xl border border-borda bg-superficie text-texto",
        className,
      )}
    >
      <div className="relative min-h-[6.5rem] flex-1 overflow-hidden">
        {/* Cena: fundo de adega com luz quente, barril ao fundo, tábua de madeira e folhagens (só decoração). */}
        <span
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background: [
              "radial-gradient(ellipse at 38% 40%, color-mix(in oklab, var(--color-aviso) 55%, transparent), transparent 62%)",
              "radial-gradient(circle at 92% 28%, color-mix(in oklab, var(--color-fundo) 55%, var(--color-badge-malt)), transparent 46%)",
              "linear-gradient(to bottom, color-mix(in oklab, var(--color-fundo) 50%, var(--color-superficie)), var(--color-superficie))",
            ].join(", "),
          }}
        />
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[18%] border-t border-aviso/30"
          style={{
            background:
              "repeating-linear-gradient(95deg, transparent 0 9px, color-mix(in oklab, var(--color-fundo) 35%, transparent) 9px 10px), linear-gradient(to bottom, color-mix(in oklab, var(--color-badge-malt) 80%, white), var(--color-badge-malt))",
          }}
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 shadow-[inset_0_0_22px_color-mix(in_oklab,var(--color-fundo)_70%,transparent)]"
        />
        <Image
          src="/loja/folhagem-topo-direita.webp"
          alt=""
          width={360}
          height={352}
          sizes="56px"
          className="pointer-events-none absolute -right-2 -top-2 w-14 opacity-90"
        />
        <Image
          src="/loja/folhagem-base-esquerda.webp"
          alt=""
          width={360}
          height={312}
          sizes="64px"
          className="pointer-events-none absolute -bottom-3 -left-3 w-16"
        />
        <Image
          src="/loja/folhagem-base-direita.webp"
          alt=""
          width={360}
          height={333}
          sizes="56px"
          className="pointer-events-none absolute -bottom-3 -right-3 w-14"
        />
        {esgotada ? <SeloEsgotado className="absolute right-2 top-2" /> : null}
        <Image
          src={imagemUrl ?? IMAGEM_PADRAO}
          alt={imagemUrl ? `${nome}, ${estilo}` : ""}
          width={160}
          height={160}
          sizes="160px"
          className="absolute bottom-[8%] left-[40%] h-[88%] w-auto -translate-x-1/2 object-contain drop-shadow-[0_6px_6px_color-mix(in_oklab,var(--color-fundo)_70%,transparent)]"
        />
      </div>
      <div className="flex flex-col gap-0 px-3 pb-1.5 pt-2">
        <h3 className="line-clamp-2 text-base font-semibold leading-tight">
          <Link
            href={`/catalogo/${cerveja.slug}`}
            className="after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria"
          >
            {nome}
          </Link>
        </h3>
        <p className="truncate text-[13px] text-texto-suave">{`${estilo} · ${volumeMl} ml`}</p>
        <div className="mt-0.5 flex items-center justify-between gap-2">
          <p className="text-xl font-bold leading-tight text-primaria">
            {formatPriceBRL(precoCentavos)}
          </p>
          <button
            type="button"
            aria-label={`Adicionar ${nome}`}
            disabled={!aoAdicionar || esgotada}
            data-pulso={pulso ? "true" : undefined}
            onClick={() => {
              aoAdicionar?.();
              setPulso(true);
              clearTimeout(timerDoPulso.current);
              timerDoPulso.current = setTimeout(() => setPulso(false), 450);
            }}
            className="group relative z-10 flex size-11 shrink-0 items-center justify-center rounded-full bg-primaria text-texto-na-primaria transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria disabled:opacity-50 motion-safe:enabled:hover:scale-110 motion-safe:enabled:active:scale-90"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full bg-primaria opacity-0 motion-safe:group-data-[pulso=true]:animate-[mais-pulso_450ms_ease-out]"
            />
            <Plus
              aria-hidden="true"
              className="relative size-6 transition-transform duration-150 motion-safe:group-enabled:group-hover:rotate-90"
            />
          </button>
        </div>
      </div>
    </article>
  );
}
