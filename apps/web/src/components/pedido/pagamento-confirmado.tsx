import { type PedidoCriado } from "@leguele/shared";
import { CircleCheck } from "lucide-react";
import Link from "next/link";
import { AvisoDePortfolio, buttonVariants, TotaisDoResumo } from "@/components/ui";

/**
 * Tela simples "Pagamento confirmado" (nota do Diego, 1/12): número e totais como gravados no pedido,
 * sem nenhum dado de cartão e sem previsão de entrega.
 */
export function PagamentoConfirmado({ pedido }: { pedido: PedidoCriado }) {
  const quantidade = pedido.itens.reduce((soma, item) => soma + item.quantidade, 0);
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 pb-6 pt-2 text-texto">
      <header className="flex flex-col items-center gap-2 pt-4 text-center">
        <CircleCheck aria-hidden="true" className="size-16 text-primaria" />
        <h1 className="font-titulo text-4xl leading-tight">Pagamento confirmado</h1>
        <p className="text-lg font-semibold text-primaria">{pedido.numero}</p>
      </header>
      <AvisoDePortfolio />
      <section
        aria-label="Resumo do pedido"
        className="rounded-3xl border border-borda bg-superficie/70 p-4"
      >
        <TotaisDoResumo
          quantidadeTotal={quantidade}
          subtotalCentavos={pedido.subtotalCentavos}
          {...(pedido.cupom && pedido.descontoCentavos
            ? { desconto: { cupom: pedido.cupom, centavos: pedido.descontoCentavos } }
            : {})}
          frete={
            pedido.freteCentavos === 0
              ? { tipo: "gratis" }
              : { tipo: "valor", centavos: pedido.freteCentavos }
          }
        />
      </section>
      <div className="flex flex-col gap-3">
        <Link href="/conta/pedidos" className={buttonVariants({ variant: "primary" })}>
          Meus pedidos
        </Link>
        <Link href="/catalogo" className={buttonVariants({ variant: "outline" })}>
          Voltar ao catálogo
        </Link>
      </div>
    </main>
  );
}
