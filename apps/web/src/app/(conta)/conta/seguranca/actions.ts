"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_MANTER } from "@/lib/auth/cookies";
import { criarAuth, gravarSessao, lerTokenDeAcesso } from "@/lib/auth/servidor";
import { trocarSenha, type ResultadoTrocaDeSenha } from "@/lib/auth/trocar-senha";
import { buscarPerfil } from "@/lib/conta/buscar-perfil";

export type RespostaTrocaDeSenha = { tipo: "ok" } | Exclude<ResultadoTrocaDeSenha, { tipo: "ok" }>;

const IR_ENTRAR = "/entrar?retorno=%2Fconta%2Fseguranca";

const texto = (valor: unknown) => (typeof valor === "string" ? valor : "");

/** Troca a senha da conta da sessão. O e-mail vem do perfil na API, nunca do formulário. */
export async function trocarSenhaAction(dados: unknown): Promise<RespostaTrocaDeSenha> {
  const token = await lerTokenDeAcesso();
  if (!token) redirect(IR_ENTRAR);
  const perfil = await buscarPerfil(token);
  if (perfil.tipo === "sem-sessao") redirect(IR_ENTRAR);
  const auth = criarAuth();
  if (perfil.tipo !== "ok" || !auth) return { tipo: "erro" };

  const campos = (dados ?? {}) as Record<string, unknown>;
  const resultado = await trocarSenha(
    {
      email: perfil.perfil.email,
      senhaAtual: texto(campos.senhaAtual),
      senha: texto(campos.senha),
      confirmacao: texto(campos.confirmacao),
    },
    { auth },
  );
  if (resultado.tipo !== "ok") return resultado;

  const manter = (await cookies()).get(COOKIE_MANTER)?.value === "1";
  await gravarSessao(resultado.sessao, manter);
  return { tipo: "ok" };
}
