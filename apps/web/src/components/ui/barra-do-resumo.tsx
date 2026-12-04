import { formatPriceBRL } from "@leguele/shared";
import { ChevronRight, ShoppingCart } from "lucide-react";
import { Button } from "./button";
import { textoDosItens } from "./totais-do-resumo";

export type BarraDoResumoProps = {
  quantidadeTotal: number;
  subtotalCentavos: number;
  aoVerResumo: () => void;
};

/**
 * Barra do resumo no celular (design do Diego): subtotal e "Resumo" (que abre o sheet) numa linha, sem falar de pagamento. Fica acima das abas.
 */
export function BarraDoResumo({
  quantidadeTotal,
  subtotalCentavos,
  aoVerResumo,
}: BarraDoResumoProps) {
  return (
    <div className="flex w-full shrink-0 flex-col border-t border-primaria/30 bg-fundo px-4 py-1 text-texto shadow-[0_-4px_8px_var(--color-fundo)]">
      <div className="flex items-center gap-3">
        <ShoppingCart aria-hidden="true" className="size-6 shrink-0 text-primaria" />
        <div className="min-w-0 flex-1 border-r border-borda pr-3">
          <p className="text-sm leading-tight text-texto-suave">{`Subtotal (${textoDosItens(quantidadeTotal)})`}</p>
          <p className="text-lg font-bold leading-tight text-primaria">
            {formatPriceBRL(subtotalCentavos)}
          </p>
        </div>
        <Button size="sm" onClick={aoVerResumo}>
          Resumo
          <ChevronRight aria-hidden="true" className="size-4" />
        </Button>
      </div>
    </div>
  );
}
