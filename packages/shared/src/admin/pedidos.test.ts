import { describe, expect, it } from "vitest";
import {
  cancelarPedidoSchema,
  filaDePedidosDoAdminSchema,
  pedidoDoAdminSchema,
  MOTIVO_DO_CANCELAMENTO_MAXIMO,
} from "./pedidos.js";

const linha = {
  id: "6f1c2d3e-4a5b-4c6d-8e7f-0a1b2c3d4e5f",
  numero: "#LB482731",
  status: "pago",
  criadoEm: "2026-12-01T10:00:00.000Z",
  totalCentavos: 6400,
  bairro: "Farol",
};

const detalhe = {
  id: linha.id,
  numero: linha.numero,
  status: "cancelado",
  criadoEm: linha.criadoEm,
  validoAte: "2026-12-01T10:30:00.000Z",
  modo: "entrega",
  pagamento: { tipo: "pix" },
  itens: [{ cervejaId: "b1", nome: "Maré Alta", precoCentavos: 3200, quantidade: 2 }],
  subtotalCentavos: 6400,
  freteCentavos: 0,
  totalCentavos: 6400,
  cliente: { nome: "Ana Souza", telefone: "82999990000" },
  enderecoDeEntrega: {
    cep: "57035000",
    rua: "Rua do Sol",
    numero: "100",
    bairro: "Farol",
    cidade: "Maceió",
    uf: "AL",
  },
  historico: [{ status: "pago", em: "2026-12-01T10:05:00.000Z" }],
  motivoDoCancelamento: "Cliente desistiu",
};

describe("filaDePedidosDoAdminSchema", () => {
  it("aceita a página com a linha mínima e o cursor", () => {
    const fila = filaDePedidosDoAdminSchema.parse({ pedidos: [linha], proximoCursor: null });

    expect(fila.pedidos[0]?.bairro).toBe("Farol");
  });

  it("descarta nome, telefone e endereço completo que vierem na linha", () => {
    const fila = filaDePedidosDoAdminSchema.parse({
      pedidos: [{ ...linha, nome: "Ana", telefone: "8299", rua: "Rua do Sol" }],
      proximoCursor: null,
    });

    expect(fila.pedidos[0]).toEqual(linha);
  });

  it("aceita bairro nulo (retirada)", () => {
    expect(
      filaDePedidosDoAdminSchema.safeParse({
        pedidos: [{ ...linha, bairro: null }],
        proximoCursor: null,
      }).success,
    ).toBe(true);
  });
});

describe("pedidoDoAdminSchema", () => {
  it("aceita o detalhe com cliente mínimo, endereço e motivo", () => {
    const pedido = pedidoDoAdminSchema.parse(detalhe);

    expect(pedido.cliente).toEqual({ nome: "Ana Souza", telefone: "82999990000" });
    expect(pedido.motivoDoCancelamento).toBe("Cliente desistiu");
  });

  it("o telefone e o endereço são opcionais (retirada sem telefone)", () => {
    const retirada: Record<string, unknown> = { ...detalhe };
    delete retirada.enderecoDeEntrega;

    expect(
      pedidoDoAdminSchema.safeParse({
        ...retirada,
        modo: "retirada",
        cliente: { nome: "Ana Souza" },
      }).success,
    ).toBe(true);
  });

  it("recusa o detalhe sem o nome do cliente", () => {
    expect(pedidoDoAdminSchema.safeParse({ ...detalhe, cliente: {} }).success).toBe(false);
  });
});

describe("cancelarPedidoSchema", () => {
  it("aceita o motivo e tira os espaços das pontas", () => {
    expect(cancelarPedidoSchema.parse({ motivo: "  Cliente desistiu  " })).toEqual({
      motivo: "Cliente desistiu",
    });
  });

  it("recusa motivo vazio ou só de espaços", () => {
    expect(cancelarPedidoSchema.safeParse({ motivo: "" }).success).toBe(false);
    expect(cancelarPedidoSchema.safeParse({ motivo: "   " }).success).toBe(false);
  });

  it("aceita 120 caracteres e recusa 121", () => {
    expect(MOTIVO_DO_CANCELAMENTO_MAXIMO).toBe(120);
    expect(cancelarPedidoSchema.safeParse({ motivo: "a".repeat(120) }).success).toBe(true);
    expect(cancelarPedidoSchema.safeParse({ motivo: "a".repeat(121) }).success).toBe(false);
  });

  it("recusa campo extra", () => {
    expect(cancelarPedidoSchema.safeParse({ motivo: "x", status: "pago" }).success).toBe(false);
  });
});
