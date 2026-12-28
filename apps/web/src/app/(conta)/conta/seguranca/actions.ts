"use server";

export type RespostaTrocaDeSenha =
  | { tipo: "ok" }
  | { tipo: "invalido"; erros: Partial<Record<"senhaAtual" | "senha" | "confirmacao", string>> }
  | { tipo: "limite" }
  | { tipo: "erro" };

export async function trocarSenhaAction(_dados: unknown): Promise<RespostaTrocaDeSenha> {
  return { tipo: "erro" };
}
