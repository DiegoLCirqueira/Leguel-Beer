import {
  ROTULO_DO_STATUS,
  STATUS_DO_PEDIDO,
  type PedidoDoCliente,
  type StatusDoPedido,
} from "@leguele/shared";
import { Check, ChefHat, Clock, Truck, X, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const ICONE: Record<StatusDoPedido, LucideIcon> = {
  "aguardando-pagamento": Clock,
  pago: Check,
  "em-preparo": ChefHat,
  "saiu-para-entrega": Truck,
  entregue: Check,
  cancelado: X,
};

const FLUXO = STATUS_DO_PEDIDO.filter((s) => s !== "cancelado");

type Etapa = { status: StatusDoPedido; estado: "concluida" | "atual" | "futura" | "cancelada" };

function etapasDo(pedido: Pick<PedidoDoCliente, "status" | "historico">): Etapa[] {
  if (pedido.status === "cancelado") {
    const chegou = FLUXO.filter((s) => pedido.historico.some((h) => h.status === s));
    const alcancadas = chegou.length > 0 ? chegou : [FLUXO[0]!];
    return [
      ...alcancadas.map((status): Etapa => ({ status, estado: "concluida" })),
      { status: "cancelado", estado: "cancelada" },
    ];
  }
  const atual = FLUXO.indexOf(pedido.status);
  return FLUXO.map((status, i): Etapa => ({
    status,
    estado: i < atual ? "concluida" : i === atual ? "atual" : "futura",
  }));
}

/** A linha que chega a uma etapa: verde se a etapa foi alcançada, vermelha no cancelado, cinza se por vir. */
const LIGACAO: Record<Etapa["estado"], "alcancada" | "futura" | "cancelada"> = {
  concluida: "alcancada",
  atual: "alcancada",
  futura: "futura",
  cancelada: "cancelada",
};

/**
 * As etapas do pedido em linha: concluídas em verde, a atual em destaque e as por vir apagadas, ligadas
 * por uma linha (verde até a atual, cinza depois, vermelha no cancelado; só decoração).
 */
export function EtapasDoPedido({
  pedido,
}: {
  pedido: Pick<PedidoDoCliente, "status" | "historico">;
}) {
  const etapas = etapasDo(pedido);
  return (
    <ol aria-label="Andamento do pedido" className="isolate flex items-start justify-between gap-1">
      {etapas.map(({ status, estado }, indice) => {
        const Icone = estado === "concluida" ? Check : ICONE[status];
        return (
          <li
            key={status}
            data-etapa={estado}
            {...(estado === "atual" ? { "aria-current": "step" as const } : {})}
            className="relative flex min-w-0 flex-1 flex-col items-center gap-1 text-center text-xs"
          >
            {indice > 0 ? (
              <span
                aria-hidden="true"
                data-ligacao={LIGACAO[estado]}
                className={cn(
                  "absolute right-1/2 top-[21px] -z-10 h-0.5 w-full",
                  LIGACAO[estado] === "alcancada" && "bg-primaria",
                  LIGACAO[estado] === "futura" && "bg-borda",
                  LIGACAO[estado] === "cancelada" && "bg-erro",
                )}
              />
            ) : null}
            <span className="flex h-11 items-center">
              <span
                aria-hidden="true"
                className={cn(
                  "flex items-center justify-center rounded-full border-2 bg-fundo",
                  estado === "atual"
                    ? "size-11 border-primaria bg-gradient-to-b from-primaria/20 to-primaria/20 text-primaria [background-color:var(--color-fundo)]"
                    : "size-9",
                  estado === "concluida" && "border-primaria bg-primaria text-fundo",
                  estado === "futura" && "border-borda text-texto-suave",
                  estado === "cancelada" &&
                    "border-erro bg-gradient-to-b from-erro/20 to-erro/20 text-erro [background-color:var(--color-fundo)]",
                )}
              >
                <Icone className="size-5" />
              </span>
            </span>
            <span
              className={cn(
                "break-words font-semibold text-[clamp(11px,3vw,12px)]",
                estado === "atual" && "text-primaria",
                estado === "futura" && "text-texto-suave",
                estado === "cancelada" && "text-erro",
              )}
            >
              {ROTULO_DO_STATUS[status]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
