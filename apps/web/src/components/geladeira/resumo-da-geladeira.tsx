import { resumirGeladeira } from "@leguele/shared";
import Link from "next/link";
import { LinhaDoResumo, TotaisDoResumo, buttonVariants } from "@/components/ui";
import type { FreteEstimado } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { ItemLocal } from "@/lib/geladeira/estado";

/** Metade da largura cada, texto centrado que pode quebrar em 2 linhas (320 px), alvo de 44 px. */
const BOTAO_LADO_A_LADO = "min-h-11 min-w-0 flex-1 px-2 text-center leading-tight";

export type LinhasDoResumoProps = {
  itens: ItemLocal[];
  aoAlterar: (cervejaId: string, quantidade: number) => void;
  aoRemover: (cervejaId: string) => void;
};

/** As cervejas da Geladeira, uma linha para cada, na ordem de entrada. */
export function LinhasDoResumo({ itens, aoAlterar, aoRemover }: LinhasDoResumoProps) {
  return (
    <ul>
      {itens.map((item) => (
        <LinhaDoResumo
          key={item.cerveja.id}
          item={item}
          aoAlterar={(quantidade) => aoAlterar(item.cerveja.id, quantidade)}
          aoRemover={() => aoRemover(item.cerveja.id)}
        />
      ))}
    </ul>
  );
}

/** Totais e as duas saídas do resumo. "Finalizar compra" leva ao checkout, que exige conta. */
export function FechamentoDoResumo({
  itens,
  frete,
}: {
  itens: ItemLocal[];
  frete?: FreteEstimado;
}) {
  const { quantidadeTotal, subtotalCentavos } = resumirGeladeira(itens);
  return (
    <div className="flex flex-col gap-3">
      <TotaisDoResumo
        quantidadeTotal={quantidadeTotal}
        subtotalCentavos={subtotalCentavos}
        frete={frete}
      />
      <div className="flex gap-3">
        <Link
          href="/checkout"
          className={cn(buttonVariants({ variant: "primary" }), BOTAO_LADO_A_LADO)}
        >
          Finalizar compra
        </Link>
        <Link
          href="/catalogo"
          className={cn(buttonVariants({ variant: "outline" }), BOTAO_LADO_A_LADO)}
        >
          Continuar comprando
        </Link>
      </div>
    </div>
  );
}
