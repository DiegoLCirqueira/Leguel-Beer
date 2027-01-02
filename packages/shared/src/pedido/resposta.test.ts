import { describe, expect, it } from "vitest";
import { pedidoCriadoSchema } from "./resposta.js";

const pedido = {
  id: "0e8e5d9c-3c55-4c64-8b1f-6e8a2f6b7a10",
  numero: "#LB482731",
  status: "aguardando-pagamento",
  criadoEm: "2026-11-13T10:00:00.000Z",
  validoAte: "2026-11-13T10:30:00.000Z",
  pagamento: { tipo: "cartao", parcelas: 3 },
  itens: [
    { cervejaId: "mare-alta", nome: "Maré Alta", precoCentavos: 3200, quantidade: 3 },
    { cervejaId: "cupuacu-ale", nome: "Cupuaçu Ale", precoCentavos: 2650, quantidade: 2 },
  ],
  subtotalCentavos: 14_900,
  freteCentavos: 1_300,
  totalCentavos: 16_200,
};

describe("pedidoCriadoSchema", () => {
  it("aceita o pedido criado", () => {
    expect(pedidoCriadoSchema.parse(pedido)).toEqual(pedido);
  });

  it("aceita o item com o volume e a imagem de hoje, e com os dois nulos", () => {
    const item = (extra: object) => ({ ...pedido.itens[0], ...extra });
    const comItem = (extra: object) => ({
      ...pedido,
      itens: [item(extra)],
      subtotalCentavos: 9_600,
      totalCentavos: 10_900,
    });

    const cheio = pedidoCriadoSchema.parse(
      comItem({ volumeMl: 600, imagemUrl: "https://cdn.leguele.test/mare-alta.png" }),
    );
    const vazio = pedidoCriadoSchema.parse(comItem({ volumeMl: null, imagemUrl: null }));

    expect(cheio.itens[0]).toMatchObject({
      volumeMl: 600,
      imagemUrl: "https://cdn.leguele.test/mare-alta.png",
    });
    expect(vazio.itens[0]).toMatchObject({ volumeMl: null, imagemUrl: null });
  });

  it("recusa volume que não é inteiro positivo no item", () => {
    for (const volumeMl of [0, -600, 600.5]) {
      const itens = [{ ...pedido.itens[0], volumeMl }];
      expect(
        pedidoCriadoSchema.safeParse({
          ...pedido,
          itens,
          subtotalCentavos: 9_600,
          totalCentavos: 10_900,
        }).success,
      ).toBe(false);
    }
  });

  it("aceita Pix, sem parcelas", () => {
    expect(pedidoCriadoSchema.safeParse({ ...pedido, pagamento: { tipo: "pix" } }).success).toBe(
      true,
    );
  });

  it("nunca ecoa token nem bandeira do cartão", () => {
    const resultado = pedidoCriadoSchema.parse({
      ...pedido,
      pagamento: { ...pedido.pagamento, token: "tok_secreto", bandeira: "visa" },
    });

    expect(JSON.stringify(resultado)).not.toContain("tok_secreto");
    expect(JSON.stringify(resultado)).not.toContain("visa");
  });

  it.each([
    ["subtotal diferente dos itens", { subtotalCentavos: 14_800 }],
    ["total diferente de subtotal mais frete", { totalCentavos: 16_000 }],
    ["número fora do padrão", { numero: "LB482731" }],
    ["sem itens", { itens: [], subtotalCentavos: 0, totalCentavos: 1_300 }],
    ["validade antes da criação", { validoAte: "2026-11-13T09:00:00.000Z" }],
    ["validade fora dos 30 minutos", { validoAte: "2026-11-13T10:31:00.000Z" }],
  ])("recusa %s", (_nome, mudanca) => {
    expect(pedidoCriadoSchema.safeParse({ ...pedido, ...mudanca }).success).toBe(false);
  });
});

describe("pedido com cupom", () => {
  // 10% de R$ 149,00 = R$ 14,90; o frete não entra no desconto.
  const comCupom = {
    ...pedido,
    cupom: "LEGUELE10",
    descontoCentavos: 1_490,
    totalCentavos: 14_710,
  };

  it("leva o código e o desconto, e o total é subtotal - desconto + frete", () => {
    expect(pedidoCriadoSchema.parse(comCupom)).toEqual(comCupom);
  });

  it.each([
    ["total sem descontar", { totalCentavos: 16_200 }],
    ["desconto sem código", { cupom: undefined }],
    ["desconto maior que o subtotal", { descontoCentavos: 14_901, totalCentavos: 0 }],
    ["desconto negativo", { descontoCentavos: -1, totalCentavos: 16_201 }],
  ])("recusa %s", (_nome, mudanca) => {
    expect(pedidoCriadoSchema.safeParse({ ...comCupom, ...mudanca }).success).toBe(false);
  });
});
