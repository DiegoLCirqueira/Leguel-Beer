import type { GeladeiraRequest, GeladeiraResponse } from "@leguele/shared";

/** O que as Server Actions da conta devolvem (nunca lançam): a tela decide o que fazer com cada caso. */
export type ResultadoDaConta =
  | { tipo: "ok"; resposta: GeladeiraResponse }
  | { tipo: "sem-sessao" }
  | { tipo: "sem-perfil" }
  | { tipo: "limite" }
  | { tipo: "erro" };

export interface ContaDaGeladeira {
  buscar: () => Promise<ResultadoDaConta>;
  enviar: (request: GeladeiraRequest) => Promise<ResultadoDaConta>;
  /** Revalida a Geladeira do convidado (sem sessão) com o preço e o estoque atuais; não grava nada. */
  validar: (request: GeladeiraRequest) => Promise<ResultadoDaConta>;
}
