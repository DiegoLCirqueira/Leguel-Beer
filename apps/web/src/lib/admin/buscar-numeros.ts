import type { NumerosDoAdmin } from "@leguele/shared";

export type ResultadoDosNumeros =
  { tipo: "ok"; numeros: NumerosDoAdmin } | { tipo: "sem-sessao" } | { tipo: "erro" };

export async function buscarNumerosDoAdmin(
  _token: string,
  _dias: number,
): Promise<ResultadoDosNumeros> {
  return { tipo: "erro" };
}
