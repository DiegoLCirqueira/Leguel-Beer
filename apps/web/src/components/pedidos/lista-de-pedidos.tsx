"use client";

import {
  formatPriceBRL,
  ROTULO_DO_STATUS,
  STATUS_DO_PEDIDO,
  type PedidoDaLista,
  type StatusDoPedido,
} from "@leguele/shared";
import { ChevronDown, ChevronRight, Filter, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { carregarMaisPedidosAction } from "@/app/(loja)/conta/pedidos/actions";
import { Button, SeloDoStatus } from "@/components/ui";
import { dataRecenteDoPedido } from "@/lib/pedidos/data-recente";

type Props = {
  status?: StatusDoPedido;
  pedidos: PedidoDaLista[];
  proximoCursor: string | null;
};

/** Filtro por status e a lista de pedidos com "Carregar mais" (20 por vez, sem repetir pedido). */
export function ListaDePedidos({ status, pedidos: inicial, proximoCursor: cursorInicial }: Props) {
  const roteador = useRouter();
  const [pedidos, setPedidos] = useState(inicial);
  const [cursor, setCursor] = useState(cursorInicial);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState(false);

  async function carregarMais() {
    if (!cursor) return;
    setCarregando(true);
    setErro(false);
    try {
      const resultado = await carregarMaisPedidosAction({ ...(status ? { status } : {}), cursor });
      if (resultado.tipo !== "ok") {
        setErro(true);
        return;
      }
      setPedidos((atuais) => {
        const ja = new Set(atuais.map((p) => p.id));
        return [...atuais, ...resultado.pedidos.filter((p) => !ja.has(p.id))];
      });
      setCursor(resultado.proximoCursor);
    } catch {
      setErro(true);
    } finally {
      setCarregando(false);
    }
  }

  return (
    <>
      <div className="relative flex items-center gap-3 rounded-2xl border-2 border-primaria/80 bg-superficie/60 px-4 py-2">
        <Filter aria-hidden="true" className="size-6 shrink-0 text-primaria" />
        <div className="flex min-w-0 flex-1 flex-col">
          <label htmlFor="filtro-de-status" className="text-xs text-texto-suave">
            Filtrar por status
          </label>
          <select
            id="filtro-de-status"
            value={status ?? ""}
            onChange={(e) =>
              roteador.push(
                e.target.value
                  ? `/conta/pedidos?status=${encodeURIComponent(e.target.value)}`
                  : "/conta/pedidos",
              )
            }
            className="-my-1.5 min-h-11 w-full appearance-none bg-transparent pr-8 font-semibold text-texto outline-none"
          >
            <option value="">Todos os pedidos</option>
            {STATUS_DO_PEDIDO.map((valor) => (
              <option key={valor} value={valor}>
                {ROTULO_DO_STATUS[valor]}
              </option>
            ))}
          </select>
        </div>
        <ChevronDown aria-hidden="true" className="pointer-events-none size-6 text-primaria" />
      </div>

      {pedidos.length === 0 ? (
        status ? (
          <p className="py-6 text-center text-texto-suave">Nenhum pedido com este status.</p>
        ) : null
      ) : (
        <ul className="flex flex-col gap-2">
          {pedidos.map((pedido) => (
            <li key={pedido.id}>
              <Link
                href={`/conta/pedidos/${pedido.id}`}
                className="grid min-h-16 grid-cols-[auto_1fr_auto_auto] items-center gap-x-3 rounded-2xl border-2 border-primaria/70 bg-superficie/60 px-3 py-2 text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primaria"
              >
                <ShoppingBag aria-hidden="true" className="size-8 text-primaria" />
                <span className="flex min-w-0 flex-col border-r border-borda pr-3">
                  <span className="font-bold">{pedido.numero}</span>
                  <span className="text-xs text-texto-suave">
                    {dataRecenteDoPedido(pedido.criadoEm)}
                  </span>
                  <span className="text-sm font-semibold">
                    {formatPriceBRL(pedido.totalCentavos)}
                  </span>
                </span>
                <SeloDoStatus status={pedido.status} />
                <ChevronRight aria-hidden="true" className="size-5 text-primaria" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      {cursor ? (
        <div className="flex flex-col items-center gap-2">
          {erro ? (
            <p role="alert" className="text-sm text-erro">
              Não foi possível carregar mais pedidos.
            </p>
          ) : null}
          <Button variant="outline" loading={carregando} onClick={carregarMais}>
            Carregar mais
          </Button>
        </div>
      ) : null}
    </>
  );
}
