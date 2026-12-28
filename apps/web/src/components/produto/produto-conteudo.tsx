"use client";

import {
  estoqueBaixo,
  formatPriceBRL,
  nivelDeAmargor,
  resumirGeladeira,
  rotuloDoAmargor,
  type CervejaDetalhe,
} from "@leguele/shared";
import { ArrowRight, Beaker, Beer, Hop, Layers, Refrigerator, Truck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import { Abas, BlocoDePreco, Button, SeloEsgotado, Stepper, StyleBadge } from "@/components/ui";
import { useGeladeira } from "@/components/geladeira/geladeira-provider";
import { useAdicionarComToast } from "@/components/geladeira/use-adicionar-com-toast";
import { IMAGEM_PADRAO, formatarTeor } from "@/lib/catalogo/formato";

const avisoDeEstoque = (n: number) =>
  n === 1 ? "Última unidade em estoque!" : `Últimas ${n} unidades em estoque!`;

/**
 * Linha do frete grátis: com o limite da API e itens na Geladeira, diz quanto falta (ou que ganhou) e leva
 * à Geladeira; sem o limite (a API falhou) ou com a Geladeira vazia, é a linha informativa de sempre.
 */
function LinhaDeFreteGratis({ minimoCentavos }: { minimoCentavos: number | null }) {
  const { pronta, estado } = useGeladeira();
  // Sem limite, ou com limite sem sentido (0): a linha informativa de sempre.
  if (minimoCentavos === null || minimoCentavos <= 0) {
    return (
      <p className="flex items-center gap-3 rounded-2xl border border-borda px-4 py-3 text-texto">
        <Truck aria-hidden="true" className="size-6 shrink-0 text-primaria" />
        Frete grátis em compras a partir de R$ 150,00
      </p>
    );
  }
  const { subtotalCentavos } = resumirGeladeira(estado.itens);
  const texto =
    !pronta || estado.itens.length === 0
      ? `Frete grátis em compras a partir de ${formatPriceBRL(minimoCentavos)}`
      : subtotalCentavos >= minimoCentavos
        ? "Você ganhou frete grátis"
        : `Faltam ${formatPriceBRL(minimoCentavos - subtotalCentavos)} para o frete grátis`;
  return (
    <Link
      href="/geladeira"
      className="flex items-center gap-3 rounded-2xl border border-borda px-4 py-3 text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria"
    >
      <Truck aria-hidden="true" className="size-6 shrink-0 text-primaria" />
      <span aria-live="polite" className="flex-1">
        {texto}
      </span>
      <ArrowRight aria-hidden="true" className="size-5 shrink-0 text-primaria" />
    </Link>
  );
}

/** Página de produto: ficha, preço com desconto, aviso de estoque, quantidade e o botão de adicionar. */
export function ProdutoConteudo({
  cerveja,
  freteGratisMinimoCentavos = null,
  sugestoes,
}: {
  cerveja: CervejaDetalhe;
  /** Mínimo do frete grátis vindo da API; `null` (ou ausente) mantém a linha fixa. */
  freteGratisMinimoCentavos?: number | null;
  /** Bloco do fim da ficha (outras cervejas do estilo); a página o monta no servidor. */
  sugestoes?: ReactNode;
}) {
  const idMotivo = useId();
  const [quantidade, setQuantidade] = useState(1);
  const { adicionarComToast, toast } = useAdicionarComToast();
  const {
    nome,
    estilo,
    categoria,
    teorAlcoolico,
    ibu,
    volumeMl,
    imagemUrl,
    descricao,
    esgotada,
    quantidadeDisponivel,
    ingredientes,
    harmonizacao,
  } = cerveja;
  const temAbas = Boolean(ingredientes || harmonizacao);
  // Cada aba só existe com texto; a descrição vai junto para não se repetir na página.
  const abas = temAbas
    ? [
        { id: "descricao", rotulo: "Descrição", conteudo: descricao },
        { id: "ingredientes", rotulo: "Ingredientes", conteudo: ingredientes },
        { id: "harmonizacao", rotulo: "Harmonização", conteudo: harmonizacao },
      ].filter((aba) => aba.conteudo)
    : [];

  return (
    <>
      <main className="relative isolate overflow-x-clip mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 pb-6 pt-2">
        <div
          aria-hidden="true"
          data-fundo-barris=""
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[34rem] overflow-hidden"
        >
          <div
            className="absolute inset-0 scale-110 bg-cover bg-center blur-[3px]"
            style={{ backgroundImage: "url(/loja/fundo-barris.webp)" }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to bottom, color-mix(in oklab, var(--color-fundo) 72%, transparent), color-mix(in oklab, var(--color-fundo) 82%, transparent) 55%, var(--color-fundo))",
            }}
          />
        </div>
        <div className="grid grid-cols-[minmax(0,5fr)_minmax(0,6fr)] items-center gap-3">
          <div className="relative flex items-end justify-center">
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-3/4 rounded-full"
              style={{
                background:
                  "radial-gradient(ellipse at 50% 60%, color-mix(in oklab, var(--color-aviso) 40%, transparent), transparent 70%)",
              }}
            />
            <Image
              src={imagemUrl ?? IMAGEM_PADRAO}
              alt={imagemUrl ? `${nome}, ${estilo}` : ""}
              width={240}
              height={420}
              sizes="(min-width: 448px) 200px, 45vw"
              priority
              className="relative h-72 w-full object-contain drop-shadow-[0_14px_14px_var(--color-sombra)]"
            />
            <span
              aria-hidden="true"
              className="absolute -bottom-1 h-3 w-4/5 rounded-[50%]"
              style={{
                background:
                  "radial-gradient(ellipse at 50% 50%, var(--color-sombra), transparent 70%)",
              }}
            />
            {esgotada ? <SeloEsgotado className="absolute right-0 top-1/3" /> : null}
          </div>
          <div className="flex min-w-0 flex-col items-start gap-2">
            <StyleBadge slug={categoria.slug} name={categoria.nome} />
            <h1 className="font-titulo text-balance text-3xl leading-tight text-texto">{nome}</h1>
            <p className="text-lg font-semibold leading-none text-primaria">{estilo}</p>
            {descricao && !temAbas ? (
              <>
                <h2 className="sr-only">Sobre a cerveja</h2>
                <p className="text-sm leading-snug text-texto-suave">{descricao}</p>
              </>
            ) : null}
            <ul
              aria-label="Ficha técnica"
              className="mt-1 flex w-full justify-around divide-x divide-borda border-t border-borda pt-2 text-center"
            >
              {nivelDeAmargor(ibu) ? (
                <li className="flex min-w-0 flex-col items-center gap-0.5 px-1">
                  <Hop aria-hidden="true" className="size-5 text-primaria" />
                  <span className="text-xs leading-tight text-texto-suave">Amargor</span>
                  <span className="text-sm font-semibold text-primaria">
                    {rotuloDoAmargor(nivelDeAmargor(ibu)!)}
                    <span className="sr-only">{`, IBU ${ibu}`}</span>
                  </span>
                </li>
              ) : null}
              <li className="flex min-w-0 flex-col items-center gap-0.5 px-1">
                <Beer aria-hidden="true" className="size-5 text-primaria" />
                <span className="text-xs leading-tight text-texto-suave">Teor alcoólico</span>
                <span className="text-sm font-semibold text-primaria">{`${formatarTeor(teorAlcoolico)}%`}</span>
              </li>
              <li className="flex min-w-0 flex-col items-center gap-0.5 px-1">
                <Beaker aria-hidden="true" className="size-5 text-primaria" />
                <span className="text-xs leading-tight text-texto-suave">Volume</span>
                <span className="text-sm font-semibold text-primaria">{`${volumeMl}\u00a0ml`}</span>
              </li>
            </ul>
          </div>
        </div>
        {cerveja.notasDeSabor ? (
          <section
            aria-labelledby={`${idMotivo}-notas`}
            className="flex items-center gap-3 overflow-hidden rounded-3xl border border-borda bg-superficie/70 px-4 py-3"
          >
            <div className="min-w-0 flex-1">
              <h2
                id={`${idMotivo}-notas`}
                className="font-titulo text-2xl leading-tight text-texto"
              >
                Notas de Sabor
              </h2>
              <p className="text-sm leading-snug text-texto-suave">{cerveja.notasDeSabor}</p>
            </div>
            <Hop aria-hidden="true" className="size-12 shrink-0 text-primaria" />
          </section>
        ) : null}
        {esgotada ? (
          <div className="rounded-3xl border border-borda bg-superficie/70 p-4">
            <BlocoDePreco
              precoCentavos={cerveja.precoCentavos}
              precoAnteriorCentavos={cerveja.precoAnteriorCentavos}
              descontoPercentual={cerveja.descontoPercentual}
            />
          </div>
        ) : (
          <div
            role="group"
            aria-label="Quantidade e preço"
            className="@container flex flex-wrap items-center gap-x-4 gap-y-3 rounded-3xl border border-borda bg-superficie/70 px-4 py-3"
          >
            <div className="flex flex-col gap-1.5 border-r border-borda pr-4 @max-[17.5rem]:border-r-0 @max-[17.5rem]:pr-0">
              <p className="text-sm text-texto">Quantidade</p>
              <Stepper
                valor={quantidade}
                aoAlterar={setQuantidade}
                max={quantidadeDisponivel}
                rotulo={`Quantidade de ${nome}`}
              />
            </div>
            <div className="flex min-w-32 flex-1 flex-col gap-0.5">
              <p className="text-sm text-texto">Total</p>
              <p
                aria-live="polite"
                className="text-2xl font-bold leading-tight text-primaria min-[360px]:text-3xl"
              >
                {formatPriceBRL(cerveja.precoCentavos * quantidade)}
              </p>
              <p className="text-xs text-texto-suave">Preço unitário</p>
              <BlocoDePreco
                compacto
                precoCentavos={cerveja.precoCentavos}
                precoAnteriorCentavos={cerveja.precoAnteriorCentavos}
                descontoPercentual={cerveja.descontoPercentual}
              />
            </div>
          </div>
        )}
        {!esgotada && estoqueBaixo(quantidadeDisponivel) ? (
          <p className="flex items-center gap-3 rounded-2xl border border-aviso bg-superficie/70 px-4 py-3 font-semibold text-aviso">
            <Layers aria-hidden="true" className="size-6 shrink-0" />
            {avisoDeEstoque(quantidadeDisponivel)}
          </p>
        ) : null}
        <Button
          disabled={esgotada}
          onClick={() => adicionarComToast(cerveja, quantidade)}
          aria-describedby={esgotada ? idMotivo : undefined}
          iconLeft={<Refrigerator aria-hidden="true" className="size-5" />}
          iconRight={
            <ArrowRight data-testid="seta-adicionar" aria-hidden="true" className="size-5" />
          }
        >
          Adicionar ao pedido
        </Button>
        {esgotada ? (
          <span id={idMotivo} className="sr-only">
            Cerveja esgotada.
          </span>
        ) : null}
        <LinhaDeFreteGratis minimoCentavos={freteGratisMinimoCentavos} />
        {temAbas ? <Abas rotulo={`Sobre a cerveja ${nome}`} itens={abas} /> : null}
        {sugestoes}
      </main>
      {toast}
    </>
  );
}
