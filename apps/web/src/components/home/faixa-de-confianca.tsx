import { Hop, Leaf, MapPin } from "lucide-react";
import Image from "next/image";

const ITENS = [
  { Icone: Leaf, texto: "Produção Artesanal" },
  { Icone: Hop, texto: "Ingredientes Selecionados" },
  { Icone: MapPin, texto: "Direto de Maceió/AL" },
];

/** Faixa de confiança da home: três garantias em texto fixo, com folhagens decorativas nos cantos. */
export function FaixaDeConfianca() {
  return (
    <div className="relative w-full">
      <Image
        src="/loja/folhagem-base-esquerda.webp"
        alt=""
        width={360}
        height={312}
        sizes="80px"
        className="pointer-events-none absolute -bottom-6 -left-4 -z-10 w-20"
      />
      <Image
        src="/loja/folhagem-base-direita.webp"
        alt=""
        width={360}
        height={333}
        sizes="80px"
        className="pointer-events-none absolute -bottom-6 -right-4 -z-10 w-20"
      />
      <ul className="grid grid-cols-3 divide-x divide-borda rounded-3xl border border-primaria/30 bg-superficie/80 py-3">
        {ITENS.map(({ Icone, texto }) => (
          <li key={texto} className="flex flex-col items-center gap-1 px-1 text-center text-xs">
            <Icone aria-hidden="true" className="size-6 text-primaria" />
            <span>{texto}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
