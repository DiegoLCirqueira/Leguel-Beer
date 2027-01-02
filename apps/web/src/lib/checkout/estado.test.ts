import { afterEach, describe, expect, it } from "vitest";
import { CHAVE_DO_CHECKOUT, gravarEstadoDoCheckout, lerEstadoDoCheckout } from "./estado";

afterEach(() => sessionStorage.clear());

describe("estado do checkout na aba", () => {
  it("guarda e lê o modo, o endereço e a forma de pagamento", () => {
    gravarEstadoDoCheckout({ modo: "entrega", enderecoId: "casa", pagamento: { tipo: "boleto" } });

    expect(lerEstadoDoCheckout()).toEqual({
      modo: "entrega",
      enderecoId: "casa",
      pagamento: { tipo: "boleto" },
    });
  });

  it.each(["cartao", "pix", "boleto"] as const)("aceita a forma %s", (tipo) => {
    gravarEstadoDoCheckout({ pagamento: { tipo } });

    expect(lerEstadoDoCheckout()).toEqual({ pagamento: { tipo } });
  });

  it("vazio, inválido ou de outro formato vira estado vazio, sem lançar", () => {
    expect(lerEstadoDoCheckout()).toEqual({});
    sessionStorage.setItem(CHAVE_DO_CHECKOUT, "{não é json");
    expect(lerEstadoDoCheckout()).toEqual({});
    for (const lixo of [{ enderecoId: 5 }, { modo: "voando" }, { pagamento: { tipo: "cheque" } }]) {
      sessionStorage.setItem(CHAVE_DO_CHECKOUT, JSON.stringify(lixo));
      expect(lerEstadoDoCheckout()).toEqual({});
    }
  });

  it("não guarda dados de cartão: só a forma de pagamento", () => {
    gravarEstadoDoCheckout({
      enderecoId: "casa",
      pagamento: { tipo: "cartao", numero: "4111111111111111", parcelas: 3 } as never,
    });

    expect(sessionStorage.getItem(CHAVE_DO_CHECKOUT)).not.toMatch(/4111|numero|parcelas/);
  });
});

describe("cupom aplicado", () => {
  it("é guardado na aba e volta na leitura; valor que não é texto é ignorado", () => {
    gravarEstadoDoCheckout({ modo: "entrega", cupom: "LEGUELE10" });
    expect(lerEstadoDoCheckout()).toEqual({ modo: "entrega", cupom: "LEGUELE10" });

    sessionStorage.setItem(CHAVE_DO_CHECKOUT, JSON.stringify({ modo: "entrega", cupom: 5 }));
    expect(lerEstadoDoCheckout()).toEqual({ modo: "entrega" });
  });
});
