import type { AdminCoupon, CreateCoupon } from "@leguele/shared";

export type Falha =
  | { tipo: "sem-sessao" }
  | { tipo: "nao-encontrado" }
  | { tipo: "codigo-em-uso"; mensagem: string }
  | { tipo: "limite" }
  | { tipo: "erro" };
export type ResultadoDaLista =
  { tipo: "ok"; cupons: AdminCoupon[] } | { tipo: "sem-sessao" } | { tipo: "erro" };
export type ResultadoDaGravacao = { tipo: "ok"; cupom: AdminCoupon } | Falha;

export async function buscarCupons(token: string): Promise<ResultadoDaLista> {
  void token;
  return { tipo: "erro" };
}
export async function criarCupom(token: string, dados: CreateCoupon): Promise<ResultadoDaGravacao> {
  void [token, dados];
  return { tipo: "erro" };
}
export async function definirAtivacao(
  token: string,
  id: string,
  ativo: boolean,
): Promise<ResultadoDaGravacao> {
  void [token, id, ativo];
  return { tipo: "erro" };
}
