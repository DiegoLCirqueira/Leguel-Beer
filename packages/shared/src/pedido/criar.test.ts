import { describe, expect, it } from "vitest";
import { chaveDeIdempotenciaSchema, criarPedidoRequestSchema } from "./criar.js";

const corpo = {
  enderecoId: "7b0c2a52-5c6e-4a3e-9f1a-0d5b6f3b1c11",
  pagamento: { tipo: "pix" },
  totalVistoCentavos: 16_200,
};

describe("criarPedidoRequestSchema", () => {
  it("aceita o id do endereço, a forma de pagamento e o total visto", () => {
    expect(criarPedidoRequestSchema.parse(corpo)).toEqual({ ...corpo, modo: "entrega" });
  });

  it("aceita cartão só com as parcelas", () => {
    const cartao = { tipo: "cartao", parcelas: 3 };

    expect(criarPedidoRequestSchema.parse({ ...corpo, pagamento: cartao }).pagamento).toEqual(
      cartao,
    );
  });

  it("ignora itens, preços e frete mandados pelo site", () => {
    const resultado = criarPedidoRequestSchema.parse({
      ...corpo,
      itens: [{ cervejaId: "mare-alta", quantidade: 99, precoCentavos: 1 }],
      freteCentavos: 0,
      subtotalCentavos: 1,
    });

    expect(resultado).toEqual({ ...corpo, modo: "entrega" });
  });

  it("modo ausente vale entrega; a entrega sem endereço passa (a API responde 422)", () => {
    const semEndereco: Partial<typeof corpo> = { ...corpo };
    delete semEndereco.enderecoId;

    expect(criarPedidoRequestSchema.parse(corpo).modo).toBe("entrega");
    expect(criarPedidoRequestSchema.parse(semEndereco)).toEqual({
      ...semEndereco,
      modo: "entrega",
    });
  });

  it("a retirada ignora o endereço, mesmo inválido, e não o guarda", () => {
    for (const enderecoId of [corpo.enderecoId, "", "a".repeat(200), 42, null]) {
      expect(criarPedidoRequestSchema.parse({ ...corpo, modo: "retirada", enderecoId })).toEqual({
        modo: "retirada",
        pagamento: corpo.pagamento,
        totalVistoCentavos: corpo.totalVistoCentavos,
      });
    }
  });

  it("recusa um modo desconhecido e aceita o boleto como forma de pagamento", () => {
    expect(criarPedidoRequestSchema.safeParse({ ...corpo, modo: "correio" }).success).toBe(false);
    expect(
      criarPedidoRequestSchema.parse({ ...corpo, pagamento: { tipo: "boleto" } }).pagamento,
    ).toEqual({ tipo: "boleto" });
  });

  it.each([
    ["sem endereço", { ...corpo, enderecoId: "" }],
    ["sem pagamento", { enderecoId: corpo.enderecoId, totalVistoCentavos: 100 }],
    ["total negativo", { ...corpo, totalVistoCentavos: -1 }],
    ["total quebrado", { ...corpo, totalVistoCentavos: 100.5 }],
    ["total zero", { ...corpo, totalVistoCentavos: 0 }],
    ["id de endereço com mais de 64 caracteres", { ...corpo, enderecoId: "a".repeat(65) }],
  ])("recusa %s", (_nome, entrada) => {
    expect(criarPedidoRequestSchema.safeParse(entrada).success).toBe(false);
  });
});

describe("chaveDeIdempotenciaSchema", () => {
  it.each(["7b0c2a52-5c6e-4a3e-9f1a-0d5b6f3b1c11", "abcdefgh12345678", "a".repeat(128)])(
    "aceita %s",
    (chave) => {
      expect(chaveDeIdempotenciaSchema.parse(chave)).toBe(chave);
    },
  );

  it.each(["", "curta", "a".repeat(129), "com espaço no meio 1234", "chave/com/barra/1234"])(
    "recusa %j",
    (chave) => {
      expect(chaveDeIdempotenciaSchema.safeParse(chave).success).toBe(false);
    },
  );
});

describe("cupom no corpo do pedido", () => {
  const corpo = { modo: "retirada", pagamento: { tipo: "pix" }, totalVistoCentavos: 5_000 };

  it("é opcional; quando vem, perde os espaços das pontas e vira maiúsculo", () => {
    expect(criarPedidoRequestSchema.parse(corpo)).not.toHaveProperty("cupom");
    expect(criarPedidoRequestSchema.parse({ ...corpo, cupom: " leguele10 " })).toMatchObject({
      cupom: "LEGUELE10",
    });
  });

  it("código fora do formato passa adiante (a resposta é Cupom inválido); vazio ou enorme não", () => {
    expect(criarPedidoRequestSchema.safeParse({ ...corpo, cupom: "a-b" }).success).toBe(true);
    for (const cupom of ["   ", "A".repeat(65), 10]) {
      expect(criarPedidoRequestSchema.safeParse({ ...corpo, cupom }).success).toBe(false);
    }
  });
});

