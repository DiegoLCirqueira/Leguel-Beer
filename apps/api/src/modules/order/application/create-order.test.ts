import { pedidoCriadoSchema, type CriarPedidoRequest } from "@leguele/shared";
import { describe, expect, it } from "vitest";
import { NotFoundError } from "../../../common/errors/not-found-error.js";
import type { CouponForOrder } from "../domain/create-order-ports.js";
import {
  AddressRequiredError,
  BirthDateRequiredError,
  CouponRejectedError,
  EmptyFridgeError,
  IdempotencyKeyReusedError,
  OutOfDeliveryAreaError,
  OutOfStockError,
  PendingOrderError,
  TotalChangedError,
  UnderageError,
} from "../domain/order-errors.js";
import {
  ANA,
  FakeCustomers,
  FakeFridge,
  FakeOrderCreation,
  FakeShipping,
  SHIP_TO,
} from "../testing/create-order-fakes.js";
import { CreateOrder } from "./create-order.js";

const AGORA = new Date("2026-11-16T15:00:00.000Z");
const CHAVE = "chave-de-idempotencia-0001";
const OUTRA_CHAVE = "outra-chave-de-idempotencia";

const PEDIDO: CriarPedidoRequest = {
  modo: "entrega",
  enderecoId: "casa",
  pagamento: { tipo: "pix" },
  // 2 x R$ 45,00 + R$ 13,00 de frete
  totalVistoCentavos: 10_300,
};

const CARTAO = { tipo: "cartao", parcelas: 2 } as const;

function setup(now: () => Date = () => AGORA) {
  const customers = new FakeCustomers();
  const shipping = new FakeShipping(customers.customers);
  const fridge = new FakeFridge();
  const creation = new FakeOrderCreation();
  let sequence = 0;
  const useCase = new CreateOrder({
    customers,
    shipping,
    fridge,
    creation,
    now,
    newId: () => `pedido-${++sequence}`,
    newNumber: () => "#LB123456",
  });
  const run = (request: CriarPedidoRequest = PEDIDO, key = CHAVE, ownerId = ANA) =>
    useCase.execute({ ownerId, key, request });
  return { customers, shipping, fridge, creation, run };
}

const perfil = (dataNascimento: string | null) => ({
  nome: "Ana Souza",
  telefone: "82912345678",
  dataNascimento,
});

describe("CreateOrder", () => {
  it("cria o pedido aguardando pagamento com itens, totais e validade de 30 minutos", async () => {
    const { run, creation } = setup();

    const { body, replayed } = await run();

    expect(replayed).toBe(false);
    expect(pedidoCriadoSchema.parse(body)).toMatchObject({
      id: "pedido-1",
      numero: "#LB123456",
      status: "aguardando-pagamento",
      criadoEm: "2026-11-16T15:00:00.000Z",
      validoAte: "2026-11-16T15:30:00.000Z",
      pagamento: { tipo: "pix" },
      itens: [{ cervejaId: "mare-alta", nome: "Maré Alta", precoCentavos: 4_500, quantidade: 2 }],
      subtotalCentavos: 9_000,
      freteCentavos: 1_300,
      totalCentavos: 10_300,
    });
    expect(creation.orders).toHaveLength(1);
  });

  it("guarda a cópia do nome, do telefone e do endereço do momento da compra", async () => {
    const { run, creation } = setup();

    await run();

    expect(creation.orders[0]).toMatchObject({
      ownerId: ANA,
      customer: { nome: "Ana Souza", telefone: "82912345678" },
      shipTo: SHIP_TO,
    });
  });

  it("no cartão guarda só as parcelas", async () => {
    const { run, creation } = setup();

    const { body } = await run({ ...PEDIDO, pagamento: CARTAO });

    expect(body.pagamento).toEqual(CARTAO);
    expect(creation.orders[0]?.payment).toEqual(CARTAO);
  });

  describe("modo de entrega", () => {
    const RETIRADA: CriarPedidoRequest = {
      modo: "retirada",
      pagamento: { tipo: "pix" },
      // 2 x R$ 45,00, sem frete
      totalVistoCentavos: 9_000,
    };

    it("retirada tem frete zero, não consulta endereço nem mapas e não guarda endereço", async () => {
      const { run, shipping, creation } = setup();

      const { body } = await run(RETIRADA);

      expect(body).toMatchObject({ modo: "retirada", freteCentavos: 0, totalCentavos: 9_000 });
      expect(shipping.calls).toBe(0);
      expect(creation.orders[0]).toMatchObject({ mode: "retirada", shipTo: null });
    });

    it("retirada ignora um endereço fora da área e o frete que viesse do corpo", async () => {
      const { run, creation } = setup();

      const { body } = await run({
        ...RETIRADA,
        enderecoId: "longe",
        freteCentavos: 1_300,
      } as CriarPedidoRequest);

      expect(body).toMatchObject({ freteCentavos: 0, totalCentavos: 9_000 });
      expect(creation.orders[0]?.shipTo).toBeNull();
    });

    it("o frete zero é só da retirada: a entrega com o total sem frete dá TOTAL_CHANGED", async () => {
      const { run, creation } = setup();

      await expect(run({ ...PEDIDO, totalVistoCentavos: 9_000 })).rejects.toBeInstanceOf(
        TotalChangedError,
      );
      expect(creation.orders).toHaveLength(0);
    });

    it("retirada com o total de entrega (com frete) dá TOTAL_CHANGED com o total novo", async () => {
      const { run } = setup();

      const erro = await run({ ...RETIRADA, totalVistoCentavos: 10_300 }).catch((e) => e);

      expect(erro).toBeInstanceOf(TotalChangedError);
      expect(erro.currentTotalCents).toBe(9_000);
    });

    it("entrega sem enderecoId é recusada e não cria nada", async () => {
      const { run, creation } = setup();
      const semEndereco: CriarPedidoRequest = {
        modo: "entrega",
        pagamento: PEDIDO.pagamento,
        totalVistoCentavos: PEDIDO.totalVistoCentavos,
      };

      await expect(run(semEndereco)).rejects.toBeInstanceOf(AddressRequiredError);
      expect(creation.orders).toHaveLength(0);
    });

    it("a mesma chave com retirada e com entrega são corpos diferentes", async () => {
      const { run } = setup();
      await run(RETIRADA);

      await expect(run(PEDIDO)).rejects.toBeInstanceOf(IdempotencyKeyReusedError);
    });

    it("o endereço mandado na retirada não muda o corpo para a idempotência", async () => {
      const { run, creation } = setup();
      await run({ ...RETIRADA, enderecoId: "casa" });

      const { replayed } = await run({ ...RETIRADA, enderecoId: "longe" });

      expect(replayed).toBe(true);
      expect(creation.orders).toHaveLength(1);
    });

    it("guarda o boleto como forma de pagamento, só o rótulo", async () => {
      const { run, creation } = setup();

      const { body } = await run({ ...PEDIDO, pagamento: { tipo: "boleto" } });

      expect(body.pagamento).toEqual({ tipo: "boleto" });
      expect(creation.orders[0]?.payment).toEqual({ tipo: "boleto" });
    });
  });

  describe("maioridade", () => {
    it("recusa menor de 18 anos e não cria nada", async () => {
      const { run, customers, creation } = setup();
      customers.customers.set(ANA, perfil("2010-05-01"));

      await expect(run()).rejects.toBeInstanceOf(UnderageError);
      expect(creation.orders).toHaveLength(0);
    });

    it("quem faz 18 anos hoje (dia de Maceió) pode comprar", async () => {
      const { run, customers } = setup();
      customers.customers.set(ANA, perfil("2008-11-16"));

      await expect(run()).resolves.toMatchObject({ replayed: false });
    });

    it("sem data de nascimento pede a data", async () => {
      const { run, customers } = setup();
      customers.customers.set(ANA, perfil(null));

      await expect(run()).rejects.toBeInstanceOf(BirthDateRequiredError);
    });

    it("conta sem perfil completo não é encontrada", async () => {
      const { run, customers } = setup();
      customers.customers.delete(ANA);

      await expect(run()).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  describe("idempotência", () => {
    it("a mesma chave com o mesmo corpo repete a resposta sem criar outro pedido", async () => {
      const { run, creation, fridge } = setup();
      const first = await run();
      const callsBefore = fridge.calls;

      const second = await run();

      expect(second).toEqual({ replayed: true, status: 201, body: first.body });
      expect(creation.orders).toHaveLength(1);
      expect(fridge.calls).toBe(callsBefore);
    });

    it("a mesma chave com outro corpo recusa com IDEMPOTENCY_KEY_REUSED", async () => {
      const { run } = setup();
      await run();

      await expect(run({ ...PEDIDO, pagamento: CARTAO })).rejects.toBeInstanceOf(
        IdempotencyKeyReusedError,
      );
    });

    it("o mesmo corpo de cartão com a mesma chave repete a resposta; outras parcelas contam como outro corpo", async () => {
      const { run } = setup();
      await run({ ...PEDIDO, pagamento: CARTAO });

      await expect(run({ ...PEDIDO, pagamento: CARTAO })).resolves.toMatchObject({
        replayed: true,
      });
      await expect(
        run({ ...PEDIDO, pagamento: { tipo: "cartao", parcelas: 3 } }),
      ).rejects.toBeInstanceOf(IdempotencyKeyReusedError);
    });

    it("a chave de uma conta não vale para outra: a outra conta cria o próprio pedido", async () => {
      const { run, customers, creation } = setup();
      customers.customers.set("outra-conta", perfil("1990-01-01"));
      await run();

      await expect(run(PEDIDO, CHAVE, "outra-conta")).resolves.toMatchObject({ replayed: false });
      expect(creation.orders.map((order) => order.ownerId)).toEqual([ANA, "outra-conta"]);
    });

    it("chave com 24 horas ou mais já não vale", async () => {
      let agora = AGORA;
      const { run, creation } = setup(() => agora);
      await run();
      creation.orders = [];
      agora = new Date(AGORA.getTime() + 24 * 60 * 60_000);

      await expect(run()).resolves.toMatchObject({ replayed: false });
    });

    it("erro não guarda a chave: a nova tentativa com a mesma chave cria o pedido", async () => {
      const { run, creation } = setup();
      await expect(run({ ...PEDIDO, totalVistoCentavos: 1 })).rejects.toBeInstanceOf(
        TotalChangedError,
      );
      expect(creation.keys).toHaveLength(0);

      await expect(run()).resolves.toMatchObject({ replayed: false });
    });
  });

  describe("pedido pendente", () => {
    it("recusa com PENDING_ORDER e o id do pedido dentro da validade", async () => {
      const { run } = setup();
      await run();

      const error = await run(PEDIDO, OUTRA_CHAVE).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(PendingOrderError);
      expect((error as PendingOrderError).orderId).toBe("pedido-1");
    });

    it("pedido vencido (30:00 em ponto) não bloqueia um novo", async () => {
      let agora = AGORA;
      const { run } = setup(() => agora);
      await run();
      agora = new Date("2026-11-16T15:30:00.000Z");

      await expect(run(PEDIDO, OUTRA_CHAVE)).resolves.toMatchObject({ replayed: false });
    });

    it("um segundo antes de vencer ainda bloqueia", async () => {
      let agora = AGORA;
      const { run } = setup(() => agora);
      await run();
      agora = new Date("2026-11-16T15:29:59.000Z");

      await expect(run(PEDIDO, OUTRA_CHAVE)).rejects.toBeInstanceOf(PendingOrderError);
    });
  });

  describe("endereço e área", () => {
    it("endereço de outro cliente ou inexistente não é encontrado", async () => {
      const { run, creation } = setup();

      await expect(run({ ...PEDIDO, enderecoId: "de-outro" })).rejects.toBeInstanceOf(
        NotFoundError,
      );
      expect(creation.orders).toHaveLength(0);
    });

    it("endereço fora da área recusa com OUT_OF_DELIVERY_AREA", async () => {
      const { run, creation } = setup();

      await expect(run({ ...PEDIDO, enderecoId: "longe" })).rejects.toBeInstanceOf(
        OutOfDeliveryAreaError,
      );
      expect(creation.orders).toHaveLength(0);
    });
  });

  describe("Geladeira e total", () => {
    it("Geladeira vazia recusa com EMPTY_FRIDGE", async () => {
      const { run, fridge } = setup();
      fridge.lines = [];

      await expect(run()).rejects.toBeInstanceOf(EmptyFridgeError);
    });

    it("total diferente do visto recusa com o total atual e os ajustes, sem criar nada", async () => {
      const { run, fridge, creation } = setup();
      fridge.lines = [{ beerId: "mare-alta", name: "Maré Alta", priceCents: 5_000, quantity: 2 }];
      fridge.adjustments = [
        {
          tipo: "preco-mudou",
          cervejaId: "mare-alta",
          nome: "Maré Alta",
          precoVistoCentavos: 4_500,
          precoAtualCentavos: 5_000,
        },
      ];

      const error = await run().catch((e: unknown) => e);

      expect(error).toBeInstanceOf(TotalChangedError);
      expect(error).toMatchObject({ currentTotalCents: 11_300, adjustments: fridge.adjustments });
      expect(creation.orders).toHaveLength(0);
      expect(creation.keys).toHaveLength(0);
    });

    it("subtotal de R$ 150,00 zera o frete e o total visto é conferido com ele", async () => {
      const { run, fridge } = setup();
      fridge.lines = [{ beerId: "mare-alta", name: "Maré Alta", priceCents: 7_500, quantity: 2 }];

      const { body } = await run({ ...PEDIDO, totalVistoCentavos: 15_000 });

      expect(body).toMatchObject({
        subtotalCentavos: 15_000,
        freteCentavos: 0,
        totalCentavos: 15_000,
      });
    });
  });

  describe("estoque", () => {
    it("falta de estoque recusa com as cervejas que faltam, sem criar nada", async () => {
      const { run, creation } = setup();
      creation.available.set("mare-alta", 1);

      const error = await run().catch((e: unknown) => e);

      expect(error).toBeInstanceOf(OutOfStockError);
      expect((error as OutOfStockError).beers).toEqual([
        { beerId: "mare-alta", name: "Maré Alta" },
      ]);
      expect(creation.orders).toHaveLength(0);
    });

    it("disponível igual ao pedido ainda cria o pedido", async () => {
      const { run, creation } = setup();
      creation.available.set("mare-alta", 2);

      await expect(run()).resolves.toMatchObject({ replayed: false });
    });

    it("cerveja que não existe mais no estoque também falta", async () => {
      const { run, creation } = setup();
      creation.available.delete("mare-alta");

      await expect(run()).rejects.toBeInstanceOf(OutOfStockError);
    });

    it("trava as cervejas em ordem fixa pelo id, qualquer que seja a ordem da Geladeira", async () => {
      const { run, fridge, creation } = setup();
      fridge.lines = [
        { beerId: "zeta", name: "Zeta", priceCents: 1_000, quantity: 1 },
        { beerId: "alfa", name: "Alfa", priceCents: 1_000, quantity: 1 },
      ];
      creation.available = new Map([
        ["zeta", 5],
        ["alfa", 5],
      ]);

      await run({ ...PEDIDO, totalVistoCentavos: 3_300 });

      expect(creation.lockedWith).toEqual([["alfa", "zeta"]]);
    });
  });
});

describe("CreateOrder com cupom", () => {
  // Geladeira dos fakes: 2 x R$ 45,00 = R$ 90,00; frete R$ 13,00. 10% = R$ 9,00.
  const COM_CUPOM: CriarPedidoRequest = {
    ...PEDIDO,
    cupom: "LEGUELE10",
    totalVistoCentavos: 9_400,
  };

  function withCoupon(mudanca: Partial<CouponForOrder> = {}, now: () => Date = () => AGORA) {
    const context = setup(now);
    context.creation.coupons.set("LEGUELE10", {
      tipo: "percentual",
      valor: 10,
      validoAte: "2026-11-16",
      minimoCentavos: null,
      limiteDeUsos: 5,
      usos: 0,
      ativo: true,
      ...mudanca,
    });
    return context;
  }

  const recusa = (promise: Promise<unknown>) =>
    promise.then(
      () => null,
      (error: unknown) =>
        error instanceof CouponRejectedError ? [error.reason, error.message] : error,
    );

  it("desconta das cervejas, não do frete, e guarda o código e o desconto no pedido", async () => {
    const { run, creation } = withCoupon();

    const { body } = await run(COM_CUPOM);

    expect(pedidoCriadoSchema.parse(body)).toMatchObject({
      subtotalCentavos: 9_000,
      cupom: "LEGUELE10",
      descontoCentavos: 900,
      freteCentavos: 1_300,
      totalCentavos: 9_400,
    });
    expect(creation.orders[0]?.coupon).toEqual({ code: "LEGUELE10", discountCents: 900 });
  });

  it("o frete grátis olha o subtotal antes do desconto", async () => {
    const { run, fridge } = withCoupon();
    fridge.lines = [{ beerId: "mare-alta", name: "Maré Alta", priceCents: 7_500, quantity: 2 }];

    const { body } = await run({ ...COM_CUPOM, totalVistoCentavos: 13_500 });

    expect(body).toMatchObject({ freteCentavos: 0, totalCentavos: 13_500 });
  });

  it.each<[string, Partial<CouponForOrder>, string, string]>([
    ["desativado", { ativo: false }, "invalido", "Cupom inválido."],
    ["vencido", { validoAte: "2026-11-15" }, "expirado", "Cupom expirado."],
    ["esgotado", { usos: 5 }, "esgotado", "Este cupom já esgotou."],
    [
      "abaixo do mínimo",
      { minimoCentavos: 9_001 },
      "minimo",
      "Válido para compras a partir de R$\u00a090,01.",
    ],
  ])("cupom %s: recusa com o motivo e não cria pedido", async (_nome, mudanca, motivo, texto) => {
    const { run, creation } = withCoupon(mudanca);

    await expect(recusa(run(COM_CUPOM))).resolves.toEqual([motivo, texto]);
    expect(creation.orders).toEqual([]);
  });

  it("a conta que já usou o cupom não o usa de novo", async () => {
    const { run, creation } = withCoupon();
    creation.usedBy.add(`${ANA}:LEGUELE10`);

    await expect(recusa(run(COM_CUPOM))).resolves.toEqual(["ja-usado", "Você já usou este cupom."]);
  });

  it("código que não existe ou fora do formato é inválido, sem consultar o que não pode ser código", async () => {
    const { run, creation } = withCoupon();

    await expect(recusa(run({ ...COM_CUPOM, cupom: "NAOEXISTE" }))).resolves.toEqual([
      "invalido",
      "Cupom inválido.",
    ]);
    await expect(recusa(run({ ...COM_CUPOM, cupom: "A\u0000B" }))).resolves.toEqual([
      "invalido",
      "Cupom inválido.",
    ]);
    expect(creation.couponLookups).toEqual(["NAOEXISTE"]);
  });

  it("a recusa do cupom vem antes do total visto", async () => {
    const { run } = withCoupon({ ativo: false });

    await expect(recusa(run({ ...COM_CUPOM, totalVistoCentavos: 1 }))).resolves.toEqual([
      "invalido",
      "Cupom inválido.",
    ]);
  });

  it("o total visto é conferido já com o desconto", async () => {
    const { run } = withCoupon();

    await expect(run({ ...COM_CUPOM, totalVistoCentavos: 10_300 })).rejects.toMatchObject({
      currentTotalCents: 9_400,
    });
  });

  it("vale até o fim do dia em Maceió", async () => {
    const at = (instant: string) => withCoupon({}, () => new Date(instant)).run(COM_CUPOM);

    await expect(at("2026-11-17T02:59:59Z")).resolves.toMatchObject({ status: 201 });
    await expect(recusa(at("2026-11-17T03:00:00Z"))).resolves.toEqual([
      "expirado",
      "Cupom expirado.",
    ]);
  });

  it("a mesma chave repete o pedido; com outro cupom, é outro corpo", async () => {
    const { run, creation } = withCoupon();
    await run(COM_CUPOM);

    await expect(run(COM_CUPOM)).resolves.toMatchObject({ replayed: true });
    await expect(run({ ...COM_CUPOM, cupom: "OUTRO" })).rejects.toBeInstanceOf(
      IdempotencyKeyReusedError,
    );
    await expect(run({ ...PEDIDO, totalVistoCentavos: 9_400 })).rejects.toBeInstanceOf(
      IdempotencyKeyReusedError,
    );
    expect(creation.orders).toHaveLength(1);
  });
});
