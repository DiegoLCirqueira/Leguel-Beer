import type { CreateCoupon } from "@leguele/shared";

export type CamposDoCupom = {
  codigo: string;
  tipo: CreateCoupon["tipo"];
  valor: string;
  validoAte: string;
  minimoCentavos: string;
  limiteDeUsos: string;
};
export type ErrosDoCupom = Partial<Record<keyof CamposDoCupom, string>>;

export function validarCupom(
  campos: CamposDoCupom,
): { erros: ErrosDoCupom; dados?: never } | { dados: CreateCoupon; erros?: never } {
  void campos;
  return { erros: {} };
}
