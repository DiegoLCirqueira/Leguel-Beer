"use client";

import type { CSSProperties } from "react";
import { useAnimacaoDasGarrafas } from "@/lib/geladeira/animacao-das-garrafas";
import { arrumarPrateleira } from "@/lib/geladeira/arrumar-prateleira";
import type { ItemLocal } from "@/lib/geladeira/estado";
import { posicaoDaFaixa, posicaoDaGarrafa } from "@/lib/geladeira/geometria";
import { FaixaDaPrateleira } from "./faixa-da-prateleira";
import { GarrafaFantasma } from "./garrafa-fantasma";
import { ImagemDaGarrafa } from "./imagem-da-garrafa";

export const IMAGEM_DA_MOLDURA = "/geladeira/moldura.webp";

export type PrateleiraDaGeladeiraProps = {
  /** Posição da prateleira na moldura, de 0 (em cima) a 3. */
  indice: number;
  categoria: { slug: string; nome: string };
  /** Só os itens desta categoria, na ordem de entrada. */
  itens: ItemLocal[];
  /** Toque numa garrafa fantasma: abre a lista de adicionar desta categoria. */
  aoAdicionar?: (categoria: { slug: string; nome: string }, botao: HTMLElement) => void;
};

const emPercentual = (p: ReturnType<typeof posicaoDaGarrafa>): CSSProperties => ({
  left: `${p.left}%`,
  bottom: `${p.bottom}%`,
  width: `${p.width}%`,
  height: `${p.height}%`,
});

/** Uma prateleira da moldura: garrafas, garrafas fantasma e a faixa sobre o parapeito. */
export function PrateleiraDaGeladeira({
  indice,
  categoria,
  itens,
  aoAdicionar,
}: PrateleiraDaGeladeiraProps) {
  const arrumacao = arrumarPrateleira(
    itens.map((i) => ({ cervejaId: i.cerveja.id, nome: i.cerveja.nome, quantidade: i.quantidade })),
  );
  const porId = new Map(itens.map((i) => [i.cerveja.id, i]));
  const garrafas = useAnimacaoDasGarrafas(
    arrumacao.garrafas.map((g) => ({
      ...g,
      imagemUrl: porId.get(g.cervejaId)?.cerveja.imagemUrl ?? null,
    })),
  );
  const faixa = posicaoDaFaixa(indice);
  const base = posicaoDaGarrafa(indice, 0, 0);
  return (
    <section aria-label={categoria.nome} className="pointer-events-none absolute inset-0">
      <div
        aria-hidden="true"
        data-luz=""
        className="absolute z-10"
        style={{
          left: "14%",
          width: "77%",
          bottom: `${base.bottom}%`,
          height: `${base.height * 0.9}%`,
          background:
            "radial-gradient(ellipse at 50% 100%, color-mix(in oklab, var(--color-aviso) 62%, transparent), transparent 70%)",
        }}
      />
      {garrafas.map((garrafa) => {
        const posicao = posicaoDaGarrafa(indice, garrafa.coluna, garrafa.fileira);
        return (
          <div
            key={garrafa.chave}
            data-garrafa=""
            data-animacao={garrafa.animacao}
            className="absolute"
            style={{
              ...emPercentual(posicao),
              zIndex: 30 - garrafa.fileira,
              filter: `brightness(${posicao.brilho})`,
            }}
          >
            <span
              aria-hidden="true"
              data-reflexo=""
              className="absolute -bottom-[1%] -left-[30%] h-[10%] w-[160%] rounded-[50%]"
              style={{
                background:
                  "radial-gradient(ellipse at 50% 40%, color-mix(in oklab, var(--color-aviso) 28%, transparent), transparent 70%)",
              }}
            />
            <div
              data-imagem=""
              key={garrafa.rodada}
              className="relative size-full origin-bottom"
              style={{ animationDelay: `${garrafa.atraso}ms` }}
            >
              <ImagemDaGarrafa imagemUrl={garrafa.imagemUrl} categoriaSlug={categoria.slug} />
            </div>
            <span
              aria-hidden="true"
              data-sombra=""
              className="absolute -bottom-[2%] -left-[15%] h-[7%] w-[130%] rounded-[50%]"
              style={{
                background:
                  "radial-gradient(ellipse at 50% 50%, var(--color-sombra), transparent 70%)",
              }}
            />
          </div>
        );
      })}
      <button
        type="button"
        aria-label={`Adicionar ${categoria.nome}`}
        onClick={(evento) => aoAdicionar?.(categoria, evento.currentTarget)}
        className="pointer-events-auto absolute z-20 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria"
        style={{
          left: "14%",
          width: "77%",
          bottom: `${faixa.bottom}%`,
          height: `${base.bottom + base.height - faixa.bottom}%`,
        }}
      />
      {arrumacao.fantasmas.map((coluna) => (
        <div
          key={`fantasma-${coluna}`}
          className="pointer-events-none absolute z-25"
          style={emPercentual(posicaoDaGarrafa(indice, coluna, 0))}
        >
          <GarrafaFantasma />
        </div>
      ))}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-35"
        style={{
          backgroundImage: `url(${IMAGEM_DA_MOLDURA})`,
          backgroundSize: "100% 100%",
          clipPath: faixa.recorte,
        }}
      />
      <div
        tabIndex={-1}
        data-titulo-da-prateleira={categoria.slug}
        className="pointer-events-none absolute left-[17.2%] z-40 flex h-[3.1%] outline-offset-2 focus-visible:outline-2 focus-visible:outline-primaria w-[71%] origin-top-left flex-col justify-center rounded-t-[3px] rounded-b-lg border-t border-primaria/55 bg-gradient-to-b from-superficie to-fundo shadow-[0_4px_10px_var(--color-sombra)]"
        style={{ bottom: `${faixa.bottom}%`, transform: `rotate(${faixa.giro}rad)` }}
      >
        <FaixaDaPrateleira
          categoriaNome={categoria.nome}
          rotulos={arrumacao.rotulos.map((rotulo) => ({
            ...rotulo,
            totalCentavos:
              rotulo.quantidade * (porId.get(rotulo.cervejaId)?.cerveja.precoCentavos ?? 0),
          }))}
        />
      </div>
    </section>
  );
}
