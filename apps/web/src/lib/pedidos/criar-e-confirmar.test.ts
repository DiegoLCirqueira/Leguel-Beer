import { afterEach, describe, expect, it, vi } from "vitest";
import { criarEConfirmarPedido } from "./criar-e-confirmar";

vi.mock("@/lib/auth/config", () => ({ urlDaApi: () => "http://api.test" }));

const ID = "6f1c2d3e-4a5b-4c6d-8e7f-0a1b2c3d4e5f";
const CHAVE = "chave-de-idempotencia-123";
const pedido = {
  id: ID,
  numero: "#LB482731",
  status: "aguardando-pagamento",
  criadoEm: "2026-12-04T10:00:00.000Z",
  validoAte: "2026-12-04T10:30:00.000Z",
  pagamento: { tipo: "pix" },
  itens: [{ cervejaId: "a", nome: "Maré Alta", precoCentavos: 3200, quantidade: 2 }],
  subtotalCentavos: 6400,
  freteCentavos: 0,
  totalCentavos: 6400,
};
const dados = {
  token: "token-1",
  chave: CHAVE,
  modo: "retirada" as const,
  pagamento: { tipo: "pix" as const },
  totalVistoCentavos: 6400,
};

type Resposta = { status: number; corpo?: unknown };
const respostas = (...lista: Resposta[]) => {
  const fetchMock = vi.fn();
  for (const r of lista) {
    fetchMock.mockResolvedValueOnce({
      status: r.status,
      ok: r.status < 400,
      json: async () => r.corpo,
    });
  }
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

afterEach(() => vi.unstubAllGlobals());

describe("criarEConfirmarPedido", () => {
  it("cria o pedido com a chave e o corpo certos e confirma o pagamento simulado", async () => {
    const fetchMock = respostas(
      { status: 201, corpo: pedido },
      { status: 200, corpo: { emailEnviado: true } },
    );

    const resultado = await criarEConfirmarPedido(dados);

    expect(resultado).toEqual({ tipo: "ok", pedidoId: ID });
    const [urlCriar, opcoesCriar] = fetchMock.mock.calls[0]!;
    expect(urlCriar).toBe("http://api.test/me/pedidos");
    expect(opcoesCriar.method).toBe("POST");
    expect(opcoesCriar.headers).toMatchObject({
      Authorization: "Bearer token-1",
      "Idempotency-Key": CHAVE,
    });
    expect(JSON.parse(opcoesCriar.body)).toEqual({
      modo: "retirada",
      pagamento: { tipo: "pix" },
      totalVistoCentavos: 6400,
    });
    const [urlConfirmar, opcoesConfirmar] = fetchMock.mock.calls[1]!;
    expect(urlConfirmar).toBe(`http://api.test/me/pedidos/${ID}/confirmar-pagamento`);
    expect(opcoesConfirmar.method).toBe("POST");
  });

  it("na entrega manda o endereço", async () => {
    const fetchMock = respostas(
      { status: 201, corpo: pedido },
      { status: 200, corpo: { emailEnviado: false } },
    );

    await criarEConfirmarPedido({ ...dados, modo: "entrega", enderecoId: "end-1" });

    expect(JSON.parse(fetchMock.mock.calls[0]![1].body)).toMatchObject({
      modo: "entrega",
      enderecoId: "end-1",
    });
  });

  it("pedido criado mas pagamento não confirmado devolve o id, sem perder o pedido", async () => {
    respostas(
      { status: 201, corpo: pedido },
      { status: 409, corpo: { code: "PAYMENT_NOT_CONFIRMABLE", message: "Não confirmável." } },
    );

    expect(await criarEConfirmarPedido(dados)).toEqual({
      tipo: "nao-confirmado",
      pedidoId: ID,
      expirado: false,
    });
  });

  it("429 só na confirmação NÃO é limite: o pedido existe, então volta nao-confirmado com o id", async () => {
    respostas(
      { status: 201, corpo: pedido },
      { status: 429, corpo: { code: "TOO_MANY_REQUESTS", message: "Muitas requisições." } },
    );

    expect(await criarEConfirmarPedido(dados)).toEqual({
      tipo: "nao-confirmado",
      pedidoId: ID,
      expirado: false,
    });
  });

  it("pedido que venceu antes de confirmar vem marcado como expirado (foi cancelado)", async () => {
    respostas(
      { status: 201, corpo: pedido },
      { status: 409, corpo: { code: "ORDER_EXPIRED", message: "O pedido expirou." } },
    );

    expect(await criarEConfirmarPedido(dados)).toEqual({
      tipo: "nao-confirmado",
      pedidoId: ID,
      expirado: true,
    });
  });

  it("outro pedido aguardando pagamento: devolve o id dele e não confirma nada", async () => {
    const fetchMock = respostas({
      status: 409,
      corpo: { code: "PENDING_ORDER", message: "Já existe.", pedidoId: ID },
    });

    expect(await criarEConfirmarPedido(dados)).toEqual({ tipo: "pedido-pendente", pedidoId: ID });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["UNDERAGE", 422],
    ["BIRTH_DATE_REQUIRED", 422],
    ["OUT_OF_DELIVERY_AREA", 422],
    ["EMPTY_FRIDGE", 422],
  ])("%s vira erro do pedido com o código", async (code, status) => {
    respostas({ status, corpo: { code, message: "mensagem" } });

    expect(await criarEConfirmarPedido(dados)).toMatchObject({ tipo: "recusado", codigo: code });
  });

  it.each(["MAPS_UNAVAILABLE", "DELIVERY_SETTINGS_MISSING"])(
    "503 %s vira recusado com a mensagem que a API devolve",
    async (code) => {
      const message = "Não conseguimos calcular o frete agora. Tente de novo em instantes.";
      respostas({ status: 503, corpo: { code, message } });

      expect(await criarEConfirmarPedido(dados)).toEqual({
        tipo: "recusado",
        codigo: code,
        mensagem: message,
      });
    },
  );

  it.each([
    ["OUT_OF_DELIVERY_AREA", 422, {}],
    ["OUT_OF_STOCK", 409, { cervejas: [{ cervejaId: "c1", nome: "IPA" }], ajustes: [] }],
  ])("%s segue com a mensagem do servidor", async (code, status, extra) => {
    respostas({ status, corpo: { code, message: "Texto do servidor.", ...extra } });

    expect(await criarEConfirmarPedido(dados)).toMatchObject({
      tipo: "recusado",
      codigo: code,
      mensagem: "Texto do servidor.",
    });
  });

  it("TOTAL_CHANGED traz o total atual e os ajustes", async () => {
    respostas({
      status: 409,
      corpo: { code: "TOTAL_CHANGED", message: "mudou", ajustes: [], totalAtualCentavos: 7000 },
    });

    expect(await criarEConfirmarPedido(dados)).toMatchObject({
      tipo: "recusado",
      codigo: "TOTAL_CHANGED",
      totalAtualCentavos: 7000,
    });
  });

  it("429 ao criar o pedido vira limite, e nada é confirmado", async () => {
    respostas({
      status: 429,
      corpo: { code: "TOO_MANY_REQUESTS", message: "Muitas requisições." },
    });

    expect(await criarEConfirmarPedido(dados)).toEqual({ tipo: "limite" });
  });

  it("401 vira sem-sessao; 500, resposta estranha e rede caída viram erro, sem lançar", async () => {
    respostas({ status: 401 });
    expect(await criarEConfirmarPedido(dados)).toEqual({ tipo: "sem-sessao" });

    respostas({ status: 500 });
    expect(await criarEConfirmarPedido(dados)).toEqual({ tipo: "erro" });

    respostas({ status: 201, corpo: { lixo: true } });
    expect(await criarEConfirmarPedido(dados)).toEqual({ tipo: "erro" });

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("rede")));
    expect(await criarEConfirmarPedido(dados)).toEqual({ tipo: "erro" });
  });
});
