"use server";

import type { PreviaDoCupom } from "@leguele/shared";

export type ResultadoDaPrevia =
  | { tipo: "ok"; previa: PreviaDoCupom }
  | { tipo: "recusado"; mensagem: string }
  | { tipo: "sem-sessao" }
  | { tipo: "limite" }
  | { tipo: "erro" };

export async function aplicarCupomAction(codigo: unknown): Promise<ResultadoDaPrevia> {
  void codigo;
  return { tipo: "recusado", mensagem: "" };
}
