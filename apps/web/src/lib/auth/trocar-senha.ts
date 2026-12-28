import type { ResultadoEntrada, Sessao } from "./gotrue";

export type EntradaTrocaDeSenha = {
  email: string;
  senhaAtual: string;
  senha: string;
  confirmacao: string;
};

export type CampoDaTroca = "senhaAtual" | "senha" | "confirmacao";

export type ResultadoTrocaDeSenha =
  | { tipo: "ok"; sessao: Sessao }
  | { tipo: "invalido"; erros: Partial<Record<CampoDaTroca, string>> }
  | { tipo: "limite" }
  | { tipo: "erro" };

export interface DependenciasTrocaDeSenha {
  auth: {
    signInPassword(email: string, senha: string): Promise<ResultadoEntrada>;
    updatePassword(accessToken: string, senha: string): Promise<boolean>;
    signOutOthers(accessToken: string): Promise<boolean>;
    signOut(accessToken: string): Promise<boolean>;
  };
}

export async function trocarSenha(
  _entrada: EntradaTrocaDeSenha,
  _dependencias: DependenciasTrocaDeSenha,
): Promise<ResultadoTrocaDeSenha> {
  return { tipo: "erro" };
}
