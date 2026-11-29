import type { CSSProperties, ReactNode } from "react";
import { ProdutoHeaderComContador } from "@/components/geladeira/cabecalhos-com-contador";
import { ALTURA_BARRA_FIXA_PX, LojaTabBar } from "@/components/ui";

// Altura da barra inferior de abas (a mesma do layout da loja).
const ALTURA_ABAS_PX = 57;

// A barra fixa do botão, acima das abas, publica a altura das duas: o toast flutua acima dela e a página reserva o espaço.
const ESTILO = {
  "--altura-barra-loja": `${ALTURA_BARRA_FIXA_PX + ALTURA_ABAS_PX}px`,
} as CSSProperties;

/** Layout da página de produto: a barra de abas fica no pé e o botão fixo, logo acima dela. */
export default function ProdutoLayout({ children }: { children: ReactNode }) {
  return (
    <div
      style={ESTILO}
      className="flex min-h-dvh flex-col pb-[calc(var(--altura-barra-loja)+env(safe-area-inset-bottom,0px))]"
    >
      <ProdutoHeaderComContador />
      <div className="flex flex-1 flex-col">{children}</div>
      <LojaTabBar />
    </div>
  );
}
