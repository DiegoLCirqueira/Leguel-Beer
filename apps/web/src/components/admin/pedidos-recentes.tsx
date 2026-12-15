import { formatPriceBRL, type PedidoDaFilaDoAdmin } from "@leguele/shared";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { SeloDoStatus } from "@/components/ui";
import { dataRecenteDoPedido } from "@/lib/pedidos/data-recente";

const PEDIDOS_NO_RESUMO = 4;

/** "Pedidos recentes" do Resumo: os 4 mais recentes, com o selo do status real e link ao detalhe. */
export function PedidosRecentes({ pedidos }: { pedidos: PedidoDaFilaDoAdmin[] }) {
  return (
    <section aria-labelledby="resumo-pedidos" className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 id="resumo-pedidos" className="text-lg font-bold">
          Pedidos recentes
        </h2>
        <Link
          href="/admin/pedidos"
          className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primaria"
        >
          Ver todos
          <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
      {pedidos.length === 0 ? (
        <p className="py-4 text-center text-texto-suave">Nenhum pedido ainda.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {pedidos.slice(0, PEDIDOS_NO_RESUMO).map((p) => (
            <li key={p.id}>
              <Link
                href={`/admin/pedidos/${p.id}`}
                className="flex min-h-16 items-center justify-between gap-2 rounded-2xl border-2 border-primaria/70 bg-superficie/60 px-3 py-2"
              >
                <span className="min-w-0">
                  <span className="block font-bold">{p.numero}</span>
                  <span className="block text-xs text-texto-suave">
                    {dataRecenteDoPedido(p.criadoEm)}
                  </span>
                  <span className="block text-sm font-semibold">
                    {formatPriceBRL(p.totalCentavos)}
                  </span>
                </span>
                <SeloDoStatus status={p.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
