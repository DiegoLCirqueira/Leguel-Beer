"use client";

import { resumirGeladeira, type EnderecoResposta } from "@leguele/shared";
import { CreditCard, ShoppingBasket, Truck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { ResultadoDoFrete } from "@/app/geladeira/frete";
import type { finalizarPedidoAction } from "@/app/checkout/finalizar";
import { useGeladeira } from "@/components/geladeira/geladeira-provider";
import { LinhaDoPedido, Toast } from "@/components/ui";
import { textoDosItens } from "@/components/ui/totais-do-resumo";
import { formatPriceBRL } from "@leguele/shared";
import { mensagemDoLimite } from "@/lib/geladeira/estado";

type Props = {
  enderecos: EnderecoResposta[];
  cotarFrete: (enderecoId: string) => Promise<ResultadoDoFrete>;
  finalizar: typeof finalizarPedidoAction;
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
export function FinalizarPedido({ enderecos }: Props) {
  const { pronta, resolvida, estado, alterarQuantidade, remover, desfazer } = useGeladeira();
  const roteador = useRouter();
  const [toast, setToast] = useState<{
    mensagem: string;
    desfazer?: Parameters<typeof desfazer>[0];
  } | null>(null);
  const vazia = pronta && resolvida && estado.itens.length === 0;
  useEffect(() => {
    if (vazia) roteador.replace("/geladeira");
  }, [vazia, roteador]);
  void enderecos;
  const { quantidadeTotal, subtotalCentavos } = resumirGeladeira(pronta ? estado.itens : []);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 pb-6 pt-2 text-texto">
      <header className="flex flex-col gap-1">
        <h1 className="font-titulo text-4xl leading-tight">Finalizar Pedido</h1>
        <p className="text-sm text-texto-suave">
          Revise seu pedido e escolha a forma de entrega e pagamento.
        </p>
      </header>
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
          {estado.itens.map((item) => (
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
      </section>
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
