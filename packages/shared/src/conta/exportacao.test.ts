import { describe, expect, it } from "vitest";
import { exportacaoDeDadosSchema } from "./exportacao.js";

const PEDIDO = {
  id: "0e8e5d9c-3c55-4c64-8b1f-6e8a2f6b7a10",
  numero: "#LB482731",
  status: "cancelado",
  criadoEm: "2026-11-13T10:00:00.000Z",
  validoAte: "2026-11-13T10:30:00.000Z",
  pagamento: { tipo: "pix" },
  itens: [{ cervejaId: "b1", nome: "Maré Alta", precoCentavos: 3200, quantidade: 3 }],
  subtotalCentavos: 9_600,
  freteCentavos: 1_300,
  totalCentavos: 10_900,
  historico: [{ status: "aguardando-pagamento", em: "2026-11-13T10:00:00.000Z" }],
};

const EXPORTACAO = {
  versao: 2,
  geradoEm: "2026-12-27T12:00:00.000Z",
  conta: {
    id: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    email: "ana@leguele.test",
    nome: "Ana Souza",
    telefone: null,
    dataNascimento: "1992-03-15",
    papel: "cliente",
    aceite: {
      termosVersao: "2026-12-15",
      privacidadeVersao: "2026-12-15",
      aceitoEm: "2026-11-01T10:00:00.000Z",
    },
  },
  enderecos: [
    {
      id: "a1",
      cep: "57035000",
      rua: "Rua do Sol",
      numero: "100",
      bairro: "Farol",
      cidade: "Maceió",
      uf: "AL",
      padrao: true,
    },
  ],
  geladeira: { itens: [{ cervejaId: "b1", nome: "Maré Alta", quantidade: 2 }] },
  pedidos: [PEDIDO],
};

describe("exportacaoDeDadosSchema", () => {
  it("aceita a cópia com a versão 2, e com as listas vazias", () => {
    expect(exportacaoDeDadosSchema.parse(EXPORTACAO).versao).toBe(2);
    expect(
      exportacaoDeDadosSchema.safeParse({
        ...EXPORTACAO,
        enderecos: [],
        geladeira: { itens: [] },
        pedidos: [],
      }).success,
    ).toBe(true);
  });

  it.each([
    ["a versão anterior", { versao: 1 }],
    ["sem a conta", { conta: undefined }],
    ["sem os pedidos", { pedidos: undefined }],
    ["data de geração inválida", { geradoEm: "ontem" }],
    ["pedido com total que não bate", { pedidos: [{ ...PEDIDO, totalCentavos: 1 }] }],
  ])("recusa %s", (_nome, mudanca) => {
    expect(exportacaoDeDadosSchema.safeParse({ ...EXPORTACAO, ...mudanca }).success).toBe(false);
  });

  it("o pedido com cupom leva o código e o desconto na cópia", () => {
    const pedido = { ...PEDIDO, cupom: "LEGUELE10", descontoCentavos: 960, totalCentavos: 9_940 };

    expect(
      exportacaoDeDadosSchema.parse({ ...EXPORTACAO, pedidos: [pedido] }).pedidos[0],
    ).toMatchObject({ cupom: "LEGUELE10", descontoCentavos: 960 });
  });

  it("descarta o que não é do contrato: motivo do cancelamento e dados internos nunca saem", () => {
    const comExtras = {
      ...EXPORTACAO,
      pedidos: [{ ...PEDIDO, motivoDoCancelamento: "interno", chaveDeIdempotencia: "k" }],
      conta: { ...EXPORTACAO.conta, senha: "x" },
    };

    const texto = JSON.stringify(exportacaoDeDadosSchema.parse(comExtras));

    expect(texto).not.toContain("interno");
    expect(texto).not.toContain("chaveDeIdempotencia");
    expect(texto).not.toContain("senha");
  });
});
