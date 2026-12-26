import { formatPriceBRL, type PedidoDaLista } from "@leguele/shared";
import { CalendarDays, ChevronRight, Clock } from "lucide-react";
import Link from "next/link";
import { SeloDoStatus } from "@/components/ui";
import { dataRecenteDoPedido } from "@/lib/pedidos/data-recente";

type Props = { pedidos: PedidoDaLista[]; erro?: boolean; agora?: Date };

/** "Pedidos recentes" da Conta: os 3 últimos, "Ver todos" e o erro com "Tentar de novo". */
export function PedidosRecentes({ pedidos, erro = false, agora }: Props) {
  if (!erro && pedidos.length === 0) return null;
  return (
    <section
      aria-labelledby="titulo-pedidos-recentes"
      className="rounded-3xl border-2 border-primaria/80 bg-superficie/60 p-4"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2
          id="titulo-pedidos-recentes"
          className="flex items-center gap-3 text-lg font-bold text-texto"
        >
          <Clock aria-hidden="true" className="size-7 text-primaria" />
          Pedidos recentes
        </h2>
        {erro ? null : (
          <Link
            href="/conta/pedidos"
            className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primaria"
          >
            Ver todos
            <ChevronRight aria-hidden="true" className="size-4" />
          </Link>
        )}
      </div>
      {erro ? (
        <div role="alert" className="flex flex-col items-start gap-1 text-sm text-texto-suave">
          <p>Não foi possível carregar seus pedidos.</p>
          <Link
            data-tentar-de-novo
            href="/conta"
            className="inline-flex min-h-11 items-center font-semibold text-primaria underline underline-offset-2"
          >
            Tentar de novo
          </Link>
        </div>
      ) : (
        <ul>
          {pedidos.map((pedido) => (
            <li key={pedido.id} className="border-t border-borda first:border-t-0">
              <Link
                href={`/conta/pedidos/${pedido.id}`}
                className="grid min-h-14 grid-cols-[auto_1fr_auto_auto] items-center gap-x-3 gap-y-1 py-2 text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria"
              >
                <CalendarDays aria-hidden="true" className="size-7 text-primaria" />
                <span className="flex min-w-0 flex-col">
                  <span className="font-bold">{pedido.numero}</span>
                  <span className="text-xs text-texto-suave">
                    {dataRecenteDoPedido(pedido.criadoEm, agora)}
                  </span>
                </span>
                <span className="flex flex-col items-end gap-1">
                  <SeloDoStatus status={pedido.status} />
                  <span className="text-sm font-semibold">
                    {formatPriceBRL(pedido.totalCentavos)}
                  </span>
                </span>
                <ChevronRight aria-hidden="true" className="size-5 text-primaria" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
