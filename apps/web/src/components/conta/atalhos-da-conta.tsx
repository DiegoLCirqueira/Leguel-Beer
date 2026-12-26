import type { PedidoDaLista } from "@leguele/shared";
import { ChevronRight, MapPin, Package } from "lucide-react";
import Link from "next/link";
import { SeloDoStatus } from "@/components/ui";

const CLASSE_DO_CARTAO =
  "relative flex min-h-36 flex-col gap-2 rounded-3xl border-2 border-primaria/80 bg-superficie/60 p-4 text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria";

export function textoDosEnderecos(quantidade: number): string {
  if (quantidade === 0) return "Nenhum endereço cadastrado";
  return quantidade === 1 ? "1 endereço cadastrado" : `${quantidade} endereços cadastrados`;
}

type Props = {
  /** Quantidade de endereços; indefinida quando a lista não pôde ser lida. */
  enderecos?: number;
  /** A lista de endereços falhou: o cartão avisa em vez de calar; tocar nele abre a lista, que tem Tentar de novo. */
  erroEnderecos?: boolean;
  ultimoPedido?: PedidoDaLista;
};

/** Os dois cartões lado a lado da Conta: Meus endereços e Meus pedidos (cada um inteiro é um toque). */
export function AtalhosDaConta({ enderecos, erroEnderecos = false, ultimoPedido }: Props) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Link href="/conta/enderecos" className={CLASSE_DO_CARTAO}>
        <span className="flex items-start justify-between gap-2">
          <MapPin aria-hidden="true" className="size-8 text-primaria" />
          <ChevronRight aria-hidden="true" className="size-6 text-primaria" />
        </span>
        <span className="text-lg font-bold leading-tight">Meus endereços</span>
        {enderecos !== undefined ? (
          <span className="text-sm text-texto-suave">{textoDosEnderecos(enderecos)}</span>
        ) : erroEnderecos ? (
          <span className="text-sm text-texto-suave">
            Não foi possível carregar seus endereços agora.
          </span>
        ) : null}
      </Link>
      <Link href="/conta/pedidos" className={CLASSE_DO_CARTAO}>
        <span className="flex items-start justify-between gap-2">
          <Package aria-hidden="true" className="size-8 text-primaria" />
          <ChevronRight aria-hidden="true" className="size-6 text-primaria" />
        </span>
        <span className="text-lg font-bold leading-tight">Meus pedidos</span>
        {ultimoPedido ? (
          <>
            <span className="text-sm text-texto-suave">Último pedido: {ultimoPedido.numero}</span>
            <SeloDoStatus status={ultimoPedido.status} className="self-start" />
          </>
        ) : (
          <span className="text-sm text-texto-suave">Nenhum pedido ainda</span>
        )}
      </Link>
    </div>
  );
}
