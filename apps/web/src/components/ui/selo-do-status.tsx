import { ROTULO_DO_STATUS, type StatusDoPedido } from "@leguele/shared";
import { Check, ChefHat, Clock, Truck, X, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const ESTILO: Record<StatusDoPedido, { Icone: LucideIcon; classes: string }> = {
  "aguardando-pagamento": { Icone: Clock, classes: "border-aviso/70 bg-aviso/15 text-aviso" },
  pago: { Icone: Check, classes: "border-sucesso/70 bg-sucesso/15 text-sucesso" },
  "em-preparo": {
    Icone: ChefHat,
    classes: "border-status-preparo/70 bg-status-preparo/15 text-status-preparo",
  },
  "saiu-para-entrega": {
    Icone: Truck,
    classes: "border-status-entrega/70 bg-status-entrega/15 text-status-entrega",
  },
  entregue: { Icone: Check, classes: "border-sucesso/70 bg-sucesso/15 text-sucesso" },
  cancelado: { Icone: X, classes: "border-erro/70 bg-erro/15 text-erro" },
};

/** Selo colorido do status do pedido (cor + ícone + rótulo; a cor nunca é a única pista). */
export function SeloDoStatus({
  status,
  className,
}: {
  status: StatusDoPedido;
  className?: string;
}) {
  const { Icone, classes } = ESTILO[status];
  return (
    <span
      className={cn(
        "inline-flex min-h-7 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold",
        classes,
        className,
      )}
    >
      <Icone aria-hidden="true" className="size-4 shrink-0" />
      {ROTULO_DO_STATUS[status]}
    </span>
  );
}
