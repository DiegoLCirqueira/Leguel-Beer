import { formatPriceBRL, type CervejaCard } from "@leguele/shared";
import Image from "next/image";
import { IMAGEM_PADRAO } from "@/lib/catalogo/formato";
import { Stepper } from "./stepper";

export type LinhaDoPedidoProps = {
  item: { cerveja: CervejaCard; quantidade: number };
  /** Recebe a quantidade pedida, mesmo acima do limite, e 0 no "−" com 1 unidade. */
  aoAlterar: (quantidade: number) => void;
};

/** Uma cerveja em "Seu pedido" (Finalizar pedido): miniatura, nome, preço, stepper e total da linha. */
export function LinhaDoPedido({ item, aoAlterar }: LinhaDoPedidoProps) {
  const { cerveja, quantidade } = item;
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-borda py-2 last:border-b-0">
      <div className="flex h-16 w-12 shrink-0 items-center justify-center rounded-lg bg-fundo/60">
        <Image
          src={cerveja.imagemUrl ?? IMAGEM_PADRAO}
          alt=""
          width={36}
          height={60}
          sizes="48px"
          className="h-14 w-auto object-contain"
        />
      </div>
      <div className="flex min-w-36 flex-1 flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <div className="min-w-0">
          <p className="font-semibold leading-tight text-texto">{cerveja.nome}</p>
          <p className="text-xs text-texto-suave">{`${cerveja.estilo} · ${cerveja.volumeMl} ml`}</p>
          <p className="font-semibold text-primaria">{formatPriceBRL(cerveja.precoCentavos)}</p>
        </div>
        <div className="flex flex-col items-end gap-0.5">
          <Stepper
            valor={quantidade}
            min={0}
            aoAlterar={aoAlterar}
            rotulo={`Quantidade de ${cerveja.nome}`}
          />
          <p className="text-sm font-semibold text-texto">
            {formatPriceBRL(cerveja.precoCentavos * quantidade)}
          </p>
        </div>
      </div>
    </li>
  );
}
