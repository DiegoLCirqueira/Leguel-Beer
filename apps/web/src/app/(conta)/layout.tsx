import type { CSSProperties, ReactNode } from "react";
import { FocoAposTentarDeNovo } from "@/components/site/foco-apos-tentar-de-novo";
import { LojaTabBarComContador } from "@/components/geladeira/cabecalhos-com-contador";
import { ALTURA_ABAS_PX, ProdutoHeader } from "@/components/ui";

const ESTILO = { "--altura-barra-loja": `${ALTURA_ABAS_PX}px` } as CSSProperties;

/** Layout da Conta: Voltar à esquerda (no lugar do perfil) e a barra de abas sem nenhuma aba ativa. */
export default function ContaLayout({ children }: { children: ReactNode }) {
  return (
    <div
      style={ESTILO}
      className="flex min-h-dvh flex-col pb-[calc(var(--altura-barra-loja)+env(safe-area-inset-bottom,0px))]"
    >
      <FocoAposTentarDeNovo />
      <ProdutoHeader voltarHref="/" />
      <div className="flex flex-1 flex-col">{children}</div>
      <LojaTabBarComContador />
    </div>
  );
}
