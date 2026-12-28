import type { ReactNode } from "react";

export type Aba = { id: string; rotulo: string; conteudo: ReactNode };

export function Abas(_props: { rotulo: string; itens: Aba[] }): ReactNode {
  return null;
}
