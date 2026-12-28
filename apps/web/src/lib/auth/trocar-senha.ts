import { novaSenhaSchema } from "@leguele/shared";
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

/**
 * Troca a senha de quem está logado. A atual é conferida entrando de novo, o que cria uma sessão: é
 * ela que fica neste aparelho; as outras, inclusive a anterior, são encerradas.
 */
export async function trocarSenha(
  { email, senhaAtual, senha, confirmacao }: EntradaTrocaDeSenha,
  { auth }: DependenciasTrocaDeSenha,
): Promise<ResultadoTrocaDeSenha> {
  const erros: Partial<Record<CampoDaTroca, string>> = {};
  if (!senhaAtual) erros.senhaAtual = "Informe a senha atual.";
  const validacao = novaSenhaSchema.safeParse({ senha, confirmacao });
  for (const problema of validacao.error?.issues ?? []) {
    const campo = problema.path[0];
    if ((campo === "senha" || campo === "confirmacao") && !erros[campo]) {
      erros[campo] = problema.message;
    }
  }
  if (!erros.senha && senhaAtual && senha === senhaAtual) {
    erros.senha = "A nova senha precisa ser diferente da atual.";
  }
  if (Object.keys(erros).length > 0) return { tipo: "invalido", erros };

  const entrada = await auth.signInPassword(email, senhaAtual);
  if (entrada.tipo === "credenciais") {
    return { tipo: "invalido", erros: { senhaAtual: "Senha atual incorreta." } };
  }
  if (entrada.tipo === "limite") return { tipo: "limite" };
  if (entrada.tipo !== "ok") return { tipo: "erro" };

  const { sessao } = entrada;
  if (!(await auth.updatePassword(sessao.accessToken, senha))) {
    await auth.signOut(sessao.accessToken);
    return { tipo: "erro" };
  }
  const encerrou =
    (await auth.signOutOthers(sessao.accessToken)) ||
    (await auth.signOutOthers(sessao.accessToken));
  if (!encerrou) console.error("Senha alterada, mas as outras sessões não foram encerradas.");
  return { tipo: "ok", sessao };
}
