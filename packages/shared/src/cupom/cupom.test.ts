import { describe, expect, it } from "vitest";
import { formatPriceBRL } from "../format-price.js";
import { codigoDoCupomSchema, descontoDoCupom, recusaDoCupom } from "./cupom.js";

describe("codigoDoCupomSchema (LB-53)", () => {
  it("tira espaços das pontas e põe em maiúsculas", () => {
    expect(codigoDoCupomSchema.parse(" leguele10 ")).toBe("LEGUELE10");
  });

  it.each(["AB", "A".repeat(21), "VERÃO15", "VERAO 15", "VERAO-15", ""])("recusa %j", (codigo) => {
    expect(codigoDoCupomSchema.safeParse(codigo).success).toBe(false);
  });
});

describe("descontoDoCupom (LB-53)", () => {
  it("percentual incide sobre o subtotal e arredonda os centavos para baixo", () => {
    expect(descontoDoCupom({ tipo: "percentual", valor: 10 }, 10_000)).toBe(1_000);
    expect(descontoDoCupom({ tipo: "percentual", valor: 15 }, 999)).toBe(149);
  });

  it("fixo é o próprio valor, nunca maior que o subtotal", () => {
    expect(descontoDoCupom({ tipo: "fixo", valor: 1_500 }, 8_000)).toBe(1_500);
    expect(descontoDoCupom({ tipo: "fixo", valor: 1_500 }, 1_000)).toBe(1_000);
  });
});

describe("recusaDoCupom (LB-53)", () => {
  // 27/12/2026 23:30 em Maceió (já é 28/12 em UTC).
  const AGORA = new Date("2026-12-28T02:30:00.000Z");
  const cupom = {
    ativo: true,
    validoAte: "2026-12-27",
    minimoCentavos: 8_000,
    limiteDeUsos: 3,
    usos: 2,
  };
  const compra = { subtotalCentavos: 8_000, jaUsou: false, agora: AGORA };
  const motivo = (mudanca: object, naCompra: object = {}) =>
    recusaDoCupom({ ...cupom, ...mudanca }, { ...compra, ...naCompra })?.mensagem;

  it("vale no último dia (horário de Maceió), no mínimo exato e no último uso", () => {
    expect(recusaDoCupom(cupom, compra)).toBeNull();
    expect(
      recusaDoCupom({ ...cupom, minimoCentavos: null, limiteDeUsos: null }, compra),
    ).toBeNull();
  });

  it("inexistente ou desativado é inválido", () => {
    expect(recusaDoCupom(null, compra)?.mensagem).toBe("Cupom inválido.");
    expect(motivo({ ativo: false })).toBe("Cupom inválido.");
  });

  it("cada problema tem a sua mensagem", () => {
    expect(motivo({ validoAte: "2026-12-26" })).toBe("Cupom expirado.");
    expect(motivo({}, { jaUsou: true })).toBe("Você já usou este cupom.");
    expect(motivo({ usos: 3 })).toBe("Este cupom já esgotou.");
    expect(motivo({}, { subtotalCentavos: 7_999 })).toBe(
      `Válido para compras a partir de ${formatPriceBRL(8_000)}.`,
    );
  });

  it("com mais de um problema vale o primeiro: inválido, expirado, já usado, esgotado, mínimo", () => {
    const tudo = { jaUsou: true, subtotalCentavos: 1 };
    const esgotadoEVencido = { usos: 3, validoAte: "2026-12-26" };

    expect(motivo({ ...esgotadoEVencido, ativo: false }, tudo)).toBe("Cupom inválido.");
    expect(motivo(esgotadoEVencido, tudo)).toBe("Cupom expirado.");
    expect(motivo({ usos: 3 }, tudo)).toBe("Você já usou este cupom.");
    expect(motivo({ usos: 3 }, { subtotalCentavos: 1 })).toBe("Este cupom já esgotou.");
  });
});
