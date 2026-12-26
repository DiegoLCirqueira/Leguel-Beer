import type { CSSProperties, ReactNode } from "react";
import { LojaTabBarComContador } from "@/components/geladeira/cabecalhos-com-contador";
import { FocoAposTentarDeNovo } from "@/components/site/foco-apos-tentar-de-novo";
import { ALTURA_ABAS_PX, ALTURA_BARRA_FIXA_PX, ProdutoHeader } from "@/components/ui";

// A barra fixa do botão, acima das abas, publica a altura das duas: o toast flutua acima dela e a página reserva o espaço.
const ESTILO = {
  "--altura-barra-loja": `${ALTURA_BARRA_FIXA_PX + ALTURA_ABAS_PX}px`,
  "--altura-abas": `${ALTURA_ABAS_PX}px`,
} as CSSProperties;

/** Layout da página de produto: a barra de abas fica no pé e o botão fixo, logo acima dela. */
export default function ProdutoLayout({ children }: { children: ReactNode }) {
  return (
    <div
      style={ESTILO}
      className="flex min-h-dvh flex-col pb-[calc(var(--altura-barra-loja)+env(safe-area-inset-bottom,0px))]"
    >
      <FocoAposTentarDeNovo />
      <ProdutoHeader />
      <div className="flex flex-1 flex-col">{children}</div>
      <LojaTabBarComContador />
    </div>
  );
}
