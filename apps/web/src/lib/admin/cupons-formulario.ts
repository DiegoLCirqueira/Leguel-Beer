import { createCouponSchema, type CreateCoupon } from "@leguele/shared";
import { reaisParaCentavos } from "./reais";

export type CamposDoCupom = {
  codigo: string;
  tipo: CreateCoupon["tipo"];
  valor: string;
  validoAte: string;
  minimoCentavos: string;
  limiteDeUsos: string;
};
export type ErrosDoCupom = Partial<Record<keyof CamposDoCupom, string>>;

const REAIS = "Informe um valor em reais maior que zero e até R$ 21.474.836,47.";
const MENSAGENS: Record<keyof CamposDoCupom, string> = {
  codigo: "Use de 3 a 20 letras sem acento ou números.",
  tipo: "Escolha o tipo de desconto.",
  valor: "Informe um percentual inteiro de 1 a 90.",
  validoAte: "Informe uma data válida.",
  minimoCentavos: REAIS,
  limiteDeUsos: "Informe um número inteiro de 1 a 2.147.483.647.",
};
const MINIMO_DO_FIXO = "A compra mínima deve ser maior que o desconto.";

const inteiro = (texto: string) => (/^\d+$/.test(texto) ? Number(texto) : Number.NaN);
const centavos = (texto: string) => reaisParaCentavos(texto) ?? Number.NaN;

/** As regras são as do contrato (`createCouponSchema`); aqui só o texto vira número e ganha mensagem. */
export function validarCupom(
  campos: CamposDoCupom,
): { erros: ErrosDoCupom; dados?: never } | { dados: CreateCoupon; erros?: never } {
  const fixo = campos.tipo === "fixo";
  const minimo = campos.minimoCentavos.trim();
  const limite = campos.limiteDeUsos.trim();
  const entrada = {
    codigo: campos.codigo,
    tipo: campos.tipo,
    valor: fixo ? centavos(campos.valor) : inteiro(campos.valor.trim()),
    validoAte: campos.validoAte,
    minimoCentavos: minimo ? centavos(minimo) : null,
    limiteDeUsos: limite ? inteiro(limite) : null,
  };
  const lido = createCouponSchema.safeParse(entrada);
  if (lido.success) return { dados: lido.data };

  const erros: ErrosDoCupom = {};
  for (const problema of lido.error.issues) {
    const campo = problema.path[0] as keyof CamposDoCupom;
    erros[campo] = campo === "valor" && fixo ? REAIS : MENSAGENS[campo];
  }
  // O contrato só confere o mínimo do fixo quando os outros campos passam; a tela mostra tudo junto.
  if (fixo && (!minimo || Number(entrada.minimoCentavos) <= entrada.valor)) {
    erros.minimoCentavos = MINIMO_DO_FIXO;
  }
  return { erros };
}
