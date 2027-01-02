"use client";

import { MENSAGEM_DE_LIMITE } from "@/lib/limite";
import { resumirGeladeira, type AjusteDaGeladeira, type EnderecoResposta } from "@leguele/shared";
import { Check, ChevronRight, CreditCard, Loader2, ShoppingBasket, Truck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ResultadoDoFrete } from "@/app/geladeira/frete";
import type { aplicarCupomAction } from "@/app/checkout/cupom";
import type { finalizarPedidoAction } from "@/app/checkout/finalizar";
import { useGeladeira } from "@/components/geladeira/geladeira-provider";
import {
  AvisosDaGeladeira,
  Button,
  buttonVariants,
  LinhaDoPedido,
  OpcaoDeEndereco,
  Toast,
} from "@/components/ui";
import type { FreteEstimado } from "@/components/ui";
import { textoDosItens } from "@/components/ui/totais-do-resumo";
import { formatPriceBRL } from "@leguele/shared";
import {
  assinarEstadoDoCheckout,
  estadoDoCheckoutBruto,
  gravarEstadoDoCheckout,
  lerEstadoDoCheckout,
  type FormaDoCheckout,
  type ModoDoCheckout,
} from "@/lib/checkout/estado";
import { mensagemDoLimite } from "@/lib/geladeira/estado";
import { CampoDoCupom, useCupom } from "./cupom-do-checkout";
import { useFreteDoEndereco } from "./use-frete-do-endereco";

type Props = {
  enderecos: EnderecoResposta[];
  cotarFrete: (enderecoId: string) => Promise<ResultadoDoFrete>;
  finalizar: typeof finalizarPedidoAction;
  aplicarCupom: typeof aplicarCupomAction;
};

const SECOES = [
  { id: "resumo", rotulo: "Resumo", Icone: ShoppingBasket },
  { id: "entrega", rotulo: "Entrega", Icone: Truck },
  { id: "pagamento", rotulo: "Pagamento", Icone: CreditCard },
];

/** Indicador Resumo, Entrega e Pagamento: as três seções da mesma página, não rotas. */
function IndicadorDeSecoes() {
  return (
    <ol aria-label="Seções do pedido" className="flex items-center justify-between gap-2">
      {SECOES.map(({ id, rotulo, Icone }, i) => (
        <li key={id} className="flex flex-1 items-center gap-2 last:flex-none">
          <a
            href={`#${id}`}
            className="flex min-h-11 flex-col items-center gap-1 text-xs font-semibold text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria"
          >
            <span
              aria-hidden="true"
              className={`flex size-10 items-center justify-center rounded-full border-2 ${i === 0 ? "border-primaria bg-primaria text-texto-na-primaria" : "border-borda-campo text-texto-suave"}`}
            >
              <Icone className="size-5" />
            </span>
            {rotulo}
          </a>
          {i < SECOES.length - 1 ? (
            <span aria-hidden="true" className="h-px flex-1 bg-borda" />
          ) : null}
        </li>
      ))}
    </ol>
  );
}

/** Finalizar pedido (design do Diego, 28/11): uma página com Seu pedido, entrega, pagamento visual e o botão. */
function textoDoFrete(modo: "entrega" | "retirada", frete?: FreteEstimado): string {
  if (modo === "retirada") return "Retirada · Grátis";
  if (!frete) return "Calculando...";
  if (frete.tipo === "valor") return formatPriceBRL(frete.centavos);
  if (frete.tipo === "gratis") return "Grátis";
  if (frete.tipo === "fora-da-area") return "Ainda não entregamos neste endereço";
  return "Não conseguimos calcular o frete agora. Tente de novo em instantes.";
}

const FORMAS = [
  { tipo: "cartao", titulo: "Cartão", detalhe: "Débito ou Crédito" },
  { tipo: "pix", titulo: "Pix", detalhe: "Aprovação na hora" },
  { tipo: "boleto", titulo: "Boleto", detalhe: "Até 1 dia útil" },
] as const;

/** Endereço pré-selecionado: o padrão, ou o primeiro da lista. */
const inicial = (enderecos: EnderecoResposta[]) =>
  (enderecos.find((e) => e.padrao) ?? enderecos[0])?.id;

const CARTAO_DE_SECAO =
  "scroll-mt-24 rounded-3xl border border-borda bg-superficie/70 p-3 flex flex-col gap-3";

export function FinalizarPedido({ enderecos, cotarFrete, finalizar, aplicarCupom }: Props) {
  const {
    pronta,
    resolvida,
    estado,
    sincronizacoes,
    alterarQuantidade,
    remover,
    desfazer,
    tentarDeNovo,
  } = useGeladeira();
  const roteador = useRouter();
  const [toast, setToast] = useState<{
    mensagem: string;
    desfazer?: Parameters<typeof desfazer>[0];
  } | null>(null);
  // A cópia local só existe no navegador: no servidor a lista é vazia, e o HTML não diverge.
  const itens = pronta ? estado.itens : [];
  const vazia = pronta && resolvida && estado.itens.length === 0;
  useEffect(() => {
    if (vazia) roteador.replace("/geladeira");
  }, [vazia, roteador]);
  // O que o cliente escolheu: só lido no navegador (no servidor é vazio, e o HTML não diverge).
  const guardado = useSyncExternalStore(assinarEstadoDoCheckout, estadoDoCheckoutBruto, () => null);
  const lembrado = guardado ? lerEstadoDoCheckout() : {};
  const modo: ModoDoCheckout = lembrado.modo ?? "entrega";
  const forma: FormaDoCheckout = lembrado.pagamento?.tipo ?? "cartao";
  const enderecoId = enderecos.some((e) => e.id === lembrado.enderecoId)
    ? lembrado.enderecoId
    : inicial(enderecos);
  const guardar = (parte: Parameters<typeof gravarEstadoDoCheckout>[0]) =>
    gravarEstadoDoCheckout({
      modo,
      ...(enderecoId ? { enderecoId } : {}),
      pagamento: { tipo: forma },
      ...(lembrado.cupom ? { cupom: lembrado.cupom } : {}),
      ...parte,
    });
  const [enviando, setEnviando] = useState(false);
  const [problema, setProblema] = useState<{
    texto: string;
    ir?: { href: string; rotulo: string };
  } | null>(null);
  // A chave só se repete para o MESMO pedido depois de uma falha sem resposta (rede, tempo esgotado).
  const chave = useRef<{ assinatura: string; valor: string } | null>(null);
  // O que a API disse que o total é (TOTAL_CHANGED), valendo enquanto o pedido não mudar.
  const [totalDaApi, setTotalDaApi] = useState<{ centavos: number; entradas: string } | null>(null);
  // Avisos do que a API ajustou na Geladeira (preço, estoque), com os textos da Geladeira.
  const [avisos, setAvisos] = useState<AjusteDaGeladeira[]>([]);
  const decidida = pronta && resolvida;
  const frete = useFreteDoEndereco(
    modo === "entrega" ? enderecoId : undefined,
    cotarFrete,
    decidida && !vazia,
    sincronizacoes,
  );
  const { quantidadeTotal, subtotalCentavos } = resumirGeladeira(itens);
  const freteCentavos =
    modo === "retirada" || frete?.tipo === "gratis"
      ? 0
      : frete?.tipo === "valor"
        ? frete.centavos
        : 0;
  const cupom = useCupom({
    guardado: lembrado.cupom,
    // `cupom: undefined` apaga o código guardado (o gravador só mantém campos preenchidos).
    guardar: (codigo) => guardar({ cupom: codigo } as Parameters<typeof guardar>[0]),
    aplicar: aplicarCupom,
    ativo: decidida && !vazia,
    sincronizacoes,
    subtotalCentavos,
    aoPerderASessao: () => roteador.push("/entrar?retorno=%2Fcheckout"),
    ressincronizar: tentarDeNovo,
  });
  const { descontoCentavos } = cupom;
  const entradas = `${subtotalCentavos}|${descontoCentavos}|${freteCentavos}|${modo}`;
  const totalCentavos =
    totalDaApi && totalDaApi.entradas === entradas
      ? totalDaApi.centavos
      : subtotalCentavos - descontoCentavos + freteCentavos;
  const freteConhecido = modo === "retirada" || frete?.tipo === "valor" || frete?.tipo === "gratis";
  // Só com a Geladeira da conta já decidida e com itens: antes disso o total visto seria zero.
  const podeFinalizar =
    decidida && estado.itens.length > 0 && !enviando && freteConhecido && !cupom.aplicando;

  const aoFinalizar = async () => {
    setProblema(null);
    setAvisos([]);
    setEnviando(true);
    const pagamento =
      forma === "cartao" ? { tipo: "cartao" as const, parcelas: 1 } : { tipo: forma };
    const codigoDoCupom = cupom.aplicado;
    const assinatura = JSON.stringify([modo, enderecoId, pagamento, totalCentavos, codigoDoCupom]);
    if (chave.current?.assinatura !== assinatura) {
      chave.current = { assinatura, valor: crypto.randomUUID() };
    }
    const resultado = await finalizar({
      chave: chave.current.valor,
      modo,
      ...(modo === "entrega" && enderecoId ? { enderecoId } : {}),
      pagamento,
      totalVistoCentavos: totalCentavos,
      ...(codigoDoCupom ? { cupom: codigoDoCupom } : {}),
    });
    // Com o pedido criado (pago ou não), o cupom já foi usado nele.
    if (resultado.tipo === "ok" || resultado.tipo === "nao-confirmado") cupom.consumir();
    if (resultado.tipo === "ok") return roteador.push(`/pedido/${resultado.pedidoId}/confirmado`);
    // Só uma falha sem resposta mantém a chave; qualquer resposta definitiva da API a troca.
    if (resultado.tipo !== "erro") chave.current = null;
    setEnviando(false);
    if (resultado.tipo === "sem-sessao") return roteador.push("/entrar?retorno=%2Fcheckout");
    if (resultado.tipo === "limite") return setProblema({ texto: MENSAGEM_DE_LIMITE });
    if (resultado.tipo === "pedido-pendente") return roteador.push("/conta/pedidos");
    if (resultado.tipo === "recusado" && resultado.codigo === "EMPTY_FRIDGE") {
      return roteador.replace("/geladeira");
    }
    if (resultado.tipo === "recusado" && resultado.codigo === "COUPON_REJECTED") {
      return cupom.recusar(resultado.mensagem);
    }
    if (resultado.tipo === "recusado") {
      if (resultado.codigo === "TOTAL_CHANGED" || resultado.codigo === "OUT_OF_STOCK") {
        // A API gravou a Geladeira ajustada: busca de novo e mostra os avisos com o total novo.
        if (resultado.totalAtualCentavos !== undefined) {
          setTotalDaApi({ centavos: resultado.totalAtualCentavos, entradas });
        }
        setAvisos(resultado.ajustes ?? []);
        tentarDeNovo();
        return setProblema({ texto: resultado.mensagem });
      }
      const dadosPessoais =
        resultado.codigo === "BIRTH_DATE_REQUIRED" || resultado.codigo === "UNDERAGE";
      return setProblema({
        texto: resultado.mensagem,
        ...(dadosPessoais
          ? { ir: { href: "/conta/dados-pessoais?retorno=%2Fcheckout", rotulo: "Dados pessoais" } }
          : {}),
      });
    }
    if (resultado.tipo === "nao-confirmado") {
      return setProblema({
        texto: resultado.expirado
          ? "Seu pedido expirou e foi cancelado. Faça um novo pedido."
          : "Seu pedido foi criado, mas o pagamento não confirmou. Veja em Meus pedidos.",
        ir: { href: "/conta/pedidos", rotulo: "Meus pedidos" },
      });
    }
    setProblema({ texto: "Não foi possível finalizar o pedido agora. Tente de novo." });
  };

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 pb-6 pt-2 text-texto">
      <header className="flex flex-col gap-1">
        <h1 className="font-titulo text-4xl leading-tight">Finalizar Pedido</h1>
        <p className="text-sm text-texto-suave">
          Revise seu pedido e escolha a forma de entrega e pagamento.
        </p>
      </header>
      {avisos.length > 0 ? <AvisosDaGeladeira ajustes={avisos} /> : null}
      <IndicadorDeSecoes />
      <section
        id="resumo"
        aria-labelledby="titulo-seu-pedido"
        className="scroll-mt-24 rounded-3xl border border-borda bg-superficie/70 p-3"
      >
        <div className="flex items-center justify-between gap-2 pb-1">
          <h2 id="titulo-seu-pedido" className="text-xl font-semibold">
            Seu pedido
          </h2>
          <span className="rounded-full border border-primaria px-3 py-0.5 text-sm font-semibold text-primaria">
            {textoDosItens(quantidadeTotal)}
          </span>
        </div>
        <ul>
          {itens.map((item) => (
            <LinhaDoPedido
              key={item.cerveja.id}
              item={item}
              aoAlterar={(quantidade) => {
                if (quantidade < 1) {
                  const d = remover(item.cerveja.id);
                  if (d)
                    setToast({ mensagem: `${item.cerveja.nome} saiu da geladeira`, desfazer: d });
                  return;
                }
                const { limite } = alterarQuantidade(item.cerveja.id, quantidade);
                if (limite !== undefined) setToast({ mensagem: mensagemDoLimite(limite) });
              }}
            />
          ))}
        </ul>
        <p className="mt-2 flex items-baseline justify-between gap-3 rounded-xl bg-gradient-to-b from-[color-mix(in_oklab,var(--color-aviso)_35%,var(--color-fundo))] to-fundo px-3 py-2">
          <span>{`Subtotal (${textoDosItens(quantidadeTotal)})`}</span>
          <span className="text-2xl font-bold text-primaria">
            {formatPriceBRL(subtotalCentavos)}
          </span>
        </p>
        <div className="mt-2 flex flex-col gap-2">
          <CampoDoCupom cupom={cupom} />
          {cupom.aplicado && !cupom.aplicando ? (
            <dl className="flex justify-between gap-3 px-3 font-semibold text-primaria">
              <dt className="min-w-0 break-all">{`Desconto (${cupom.aplicado})`}</dt>
              <dd className="shrink-0">{`- ${formatPriceBRL(descontoCentavos)}`}</dd>
            </dl>
          ) : null}
        </div>
      </section>
      <section id="entrega" aria-labelledby="titulo-entrega" className={CARTAO_DE_SECAO}>
        <h2 id="titulo-entrega" className="text-xl font-semibold">
          Entrega ou retirada
        </h2>
        <div role="radiogroup" aria-labelledby="titulo-entrega" className="grid grid-cols-2 gap-2">
          {(
            [
              ["entrega", "Entrega", "Receba no seu endereço"],
              ["retirada", "Retirada", ""],
            ] as const
          ).map(([valor, titulo, detalhe]) => (
            <label
              key={valor}
              className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-2xl border-2 p-3 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primaria ${modo === valor ? "border-primaria bg-superficie" : "border-borda-campo"}`}
            >
              <input
                type="radio"
                name="modo-de-entrega"
                value={valor}
                checked={modo === valor}
                onChange={() => guardar({ modo: valor })}
                className="size-5 shrink-0 accent-primaria"
              />
              <span className="flex flex-col text-sm">
                <span className="font-semibold">{titulo}</span>
                {detalhe ? <span className="text-xs text-texto-suave">{detalhe}</span> : null}
              </span>
            </label>
          ))}
        </div>
        {modo === "entrega" ? (
          enderecos.length === 0 ? (
            <div className="flex flex-col gap-2">
              <p>Cadastre um endereço para continuar.</p>
              <Link href="/conta/enderecos/novo" className={buttonVariants({ variant: "primary" })}>
                Adicionar endereço
              </Link>
            </div>
          ) : (
            <>
              <ul className="flex flex-col gap-2">
                {enderecos.map((endereco) => (
                  <OpcaoDeEndereco
                    key={endereco.id}
                    endereco={endereco}
                    grupo="endereco-de-entrega"
                    selecionado={endereco.id === enderecoId}
                    aoEscolher={(id) => guardar({ enderecoId: id })}
                  />
                ))}
              </ul>
              <Link
                href="/conta/enderecos/novo"
                className="inline-flex min-h-11 items-center font-semibold text-primaria underline underline-offset-2"
              >
                Adicionar novo endereço
              </Link>
            </>
          )
        ) : null}
        <dl className="flex flex-col gap-1 text-sm">
          <div className="flex justify-between gap-4 text-texto-suave">
            <dt>Frete</dt>
            <dd className="text-right">{textoDoFrete(modo, frete)}</dd>
          </div>
          <div className="flex justify-between gap-4 text-base font-semibold">
            <dt>Total</dt>
            <dd>{formatPriceBRL(totalCentavos)}</dd>
          </div>
        </dl>
        {modo === "entrega" && frete?.tipo === "fora-da-area" ? (
          <div className="flex flex-col gap-2">
            <Link href="/conta/enderecos" className={buttonVariants({ variant: "primary" })}>
              Alterar endereço
            </Link>
            <Link href="/catalogo" className={buttonVariants({ variant: "outline" })}>
              Voltar ao catálogo
            </Link>
          </div>
        ) : null}
      </section>
      <section id="pagamento" aria-labelledby="titulo-pagamento" className={CARTAO_DE_SECAO}>
        <h2 id="titulo-pagamento" className="text-xl font-semibold">
          Pagamento <span className="text-sm font-normal text-texto-suave">(apenas visual)</span>
        </h2>
        <p className="text-sm text-texto-suave">Projeto sem fins lucrativos: nada é cobrado.</p>
        <div
          role="radiogroup"
          aria-labelledby="titulo-pagamento"
          className="grid grid-cols-3 gap-2"
        >
          {FORMAS.map(({ tipo, titulo, detalhe }) => (
            <label
              key={tipo}
              className={`flex min-h-11 cursor-pointer flex-col gap-0.5 rounded-2xl border-2 p-2 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primaria ${forma === tipo ? "border-primaria bg-superficie" : "border-borda-campo"}`}
            >
              <input
                type="radio"
                name="forma-de-pagamento"
                value={tipo}
                checked={forma === tipo}
                onChange={() => guardar({ pagamento: { tipo } })}
                className="sr-only"
              />
              <span className="font-semibold">{titulo}</span>
              <span className="text-xs text-texto-suave">{detalhe}</span>
            </label>
          ))}
        </div>
      </section>
      {problema ? (
        <p
          role="alert"
          className="rounded-xl border border-aviso bg-superficie px-3 py-2 text-sm font-semibold text-aviso"
        >
          {problema.texto}{" "}
          {problema.ir ? (
            <Link href={problema.ir.href} className="text-primaria underline underline-offset-2">
              {problema.ir.rotulo}
            </Link>
          ) : null}
        </p>
      ) : null}
      <Button disabled={!podeFinalizar} onClick={aoFinalizar}>
        {enviando ? (
          <Loader2 aria-hidden="true" className="size-5 animate-spin motion-reduce:animate-none" />
        ) : (
          <Check aria-hidden="true" className="size-5" />
        )}
        Finalizar pedido
        <ChevronRight aria-hidden="true" className="size-5" />
      </Button>
      <p className="text-center text-xs text-texto-suave">
        Aprecie com moderação. Ao finalizar, você aceita os{" "}
        <Link href="/termos" className="font-semibold text-primaria underline underline-offset-2">
          Termos de Uso
        </Link>
        .
      </p>
      {toast ? (
        <Toast
          mensagem={toast.mensagem}
          acao={
            toast.desfazer
              ? { rotulo: "Desfazer", aoAcionar: () => desfazer(toast.desfazer!) }
              : undefined
          }
          aoFechar={() => setToast(null)}
        />
      ) : null}
    </main>
  );
}
