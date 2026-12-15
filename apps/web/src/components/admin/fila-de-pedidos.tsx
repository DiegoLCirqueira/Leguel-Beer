"use client";

import {
  formatPriceBRL,
  ROTULO_DO_STATUS,
  STATUS_DO_PEDIDO,
  type PedidoDaFilaDoAdmin,
  type StatusDoPedido,
} from "@leguele/shared";
import { ChevronRight, ClipboardList } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { carregarMaisFilaAction } from "@/app/admin/pedidos/actions";
import { Button, EstadoVazio, SeloDoStatus } from "@/components/ui";
import { dataRecenteDoPedido } from "@/lib/pedidos/data-recente";

type Props = {
  status?: StatusDoPedido;
  pedidos: PedidoDaFilaDoAdmin[];
  proximoCursor: string | null;
};

/** Filtro por status e a fila de pedidos com "Carregar mais" (20 por vez, sem repetir pedido). */
export function FilaDePedidos({ status, pedidos: inicial, proximoCursor: cursorInicial }: Props) {
  const roteador = useRouter();
  const [pedidos, setPedidos] = useState(inicial);
  const [cursor, setCursor] = useState(cursorInicial);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState(false);
  const emEnvio = useRef(false);

  async function carregarMais() {
    if (!cursor || emEnvio.current) return;
    emEnvio.current = true;
    setCarregando(true);
    setErro(false);
    try {
      const r = await carregarMaisFilaAction({ ...(status ? { status } : {}), cursor });
      if (r.tipo !== "ok") {
        setErro(true);
        return;
      }
      setPedidos((atuais) => {
        const ja = new Set(atuais.map((p) => p.id));
        return [...atuais, ...r.pedidos.filter((p) => !ja.has(p.id))];
      });
      setCursor(r.proximoCursor);
    } catch {
      setErro(true);
    } finally {
      emEnvio.current = false;
      setCarregando(false);
    }
  }

  return (
    <>
      <div className="flex flex-col gap-1">
        <label htmlFor="filtro-de-status-admin" className="text-sm font-semibold">
          Filtrar por status
        </label>
        <select
          id="filtro-de-status-admin"
          value={status ?? ""}
          onChange={(e) =>
            roteador.push(
              e.target.value
                ? `/admin/pedidos?status=${encodeURIComponent(e.target.value)}`
                : "/admin/pedidos",
            )
          }
          className="min-h-11 w-full rounded-xl border-2 border-borda bg-fundo/60 px-3 text-texto outline-none focus-visible:border-primaria"
        >
          <option value="">Todos os pedidos</option>
          {STATUS_DO_PEDIDO.map((valor) => (
            <option key={valor} value={valor}>
              {ROTULO_DO_STATUS[valor]}
            </option>
          ))}
        </select>
      </div>

      {pedidos.length === 0 ? (
        <EstadoVazio
          icone={ClipboardList}
          titulo={status ? "Nenhum pedido com este status." : "Nenhum pedido ainda."}
          texto={
            status
              ? "Escolha outro filtro para ver os demais."
              : "Os pedidos da loja aparecem aqui."
          }
        />
      ) : (
        <ul className="flex flex-col gap-2">
          {pedidos.map((p) => (
            <li key={p.id}>
              <Link
                href={`/admin/pedidos/${p.id}`}
                className="flex min-h-16 items-center justify-between gap-2 rounded-2xl border-2 border-primaria/70 bg-superficie/60 px-3 py-2"
              >
                <span className="min-w-0">
                  <span className="block font-bold">{p.numero}</span>
                  <span className="block text-xs text-texto-suave">
                    {dataRecenteDoPedido(p.criadoEm)} • {p.bairro ?? "Retirada"}
                  </span>
                  <span className="block text-sm font-semibold">
                    {formatPriceBRL(p.totalCentavos)}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1">
                  <SeloDoStatus status={p.status} />
                  <ChevronRight aria-hidden="true" className="size-5 text-primaria" />
                </span>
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
