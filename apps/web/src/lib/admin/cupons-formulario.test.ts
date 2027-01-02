import { describe, expect, it } from "vitest";
import { validarCupom, type CamposDoCupom } from "./cupons-formulario";

const campos: CamposDoCupom = {
  codigo: " verao15 ",
  tipo: "percentual",
  valor: "15",
  validoAte: "2027-02-28",
  minimoCentavos: "",
  limiteDeUsos: "",
};
const erros = (mudanca: Partial<CamposDoCupom>) =>
  Object.keys(validarCupom({ ...campos, ...mudanca }).erros ?? {});

describe("validarCupom", () => {
  it("monta o corpo do contrato: código normalizado, opcionais nulos, sem ativo", () => {
    expect(validarCupom(campos)).toEqual({
      dados: {
        codigo: "VERAO15",
        tipo: "percentual",
        valor: 15,
        validoAte: "2027-02-28",
        minimoCentavos: null,
        limiteDeUsos: null,
      },
    });
  });

  it("no fixo, valor e mínimo em reais viram centavos", () => {
    const r = validarCupom({
      ...campos,
      tipo: "fixo",
      valor: "15",
      minimoCentavos: "R$ 1.234",
      limiteDeUsos: "3",
    });
    expect(r.dados).toMatchObject({ valor: 1500, minimoCentavos: 123400, limiteDeUsos: 3 });
  });

  it.each(["0", "91", "10,5", "1e1", "", "-1"])("percentual %j é recusado", (valor) => {
    expect(erros({ valor })).toEqual(["valor"]);
  });

  it.each(["1", "90"])("percentual %j vale", (valor) => {
    expect(erros({ valor })).toEqual([]);
  });

  it("no fixo, o mínimo é obrigatório e maior que o desconto", () => {
    const fixo = { tipo: "fixo", valor: "15" } as const;
    expect(erros(fixo)).toEqual(["minimoCentavos"]);
    expect(erros({ ...fixo, minimoCentavos: "15,00" })).toEqual(["minimoCentavos"]);
    expect(erros({ ...fixo, minimoCentavos: "15,01" })).toEqual([]);
  });

  it.each(["", "2027-02-30", "0000-01-01", "28/02/2027"])("data %j é recusada", (validoAte) => {
    expect(erros({ validoAte })).toEqual(["validoAte"]);
  });

  it("código curto ou com acento, limite zero e valor acima de 32 bits são recusados", () => {
    expect(erros({ codigo: "ab" })).toEqual(["codigo"]);
    expect(erros({ codigo: "VERÃO" })).toEqual(["codigo"]);
    expect(erros({ limiteDeUsos: "0" })).toEqual(["limiteDeUsos"]);
    expect(erros({ limiteDeUsos: "2147483648" })).toEqual(["limiteDeUsos"]);
    expect(erros({ minimoCentavos: "99999999999" })).toEqual(["minimoCentavos"]);
  });
});
