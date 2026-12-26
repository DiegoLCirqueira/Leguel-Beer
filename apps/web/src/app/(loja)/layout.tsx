import type { CSSProperties, ReactNode } from "react";
import { LojaTabBarComContador } from "@/components/geladeira/cabecalhos-com-contador";
import { FocoAposTentarDeNovo } from "@/components/site/foco-apos-tentar-de-novo";
import { ALTURA_ABAS_PX, ALTURA_CABECALHO_PX, LojaHeader } from "@/components/ui";

// Alturas da barra e do header, publicadas em variável CSS: o que flutua acima da barra (toast) e a
// Geladeira (que ocupa o espaço entre os dois) leem daqui; fora da loja a barra é 0.
const ESTILO = {
  "--altura-barra-loja": `${ALTURA_ABAS_PX}px`,
  "--altura-header-loja": `${ALTURA_CABECALHO_PX}px`,
} as CSSProperties;

export default function LojaLayout({ children }: { children: ReactNode }) {
  return (
    <div
      style={ESTILO}
      className="flex min-h-dvh flex-col pb-[calc(var(--altura-barra-loja)+env(safe-area-inset-bottom,0px))]"
    >
      <FocoAposTentarDeNovo />
      <LojaHeader />
      <div className="flex flex-1 flex-col">{children}</div>
      <LojaTabBarComContador />
    </div>
  );
}
