import { afterEach, describe, expect, it, vi } from "vitest";
import {
  avancarPedidoDoAdmin,
  buscarPedidoDoAdmin,
  cancelarPedidoDoAdmin,
  listarFilaDoAdmin,
} from "./pedidos";

vi.mock("@/lib/auth/config", () => ({ urlDaApi: () => "http://api.test" }));

const ID = "0f8fad5b-d9cb-469f-a165-70867728950e";
const linha = {
  id: ID,
  numero: "#LB001292",
  status: "pago",
  criadoEm: "2026-11-09T19:31:00.000Z",
  totalCentavos: 6970,
  bairro: "Ponta Verde",
};
const pedido = {
  id: ID,
  numero: "#LB001292",
  status: "pago",
  criadoEm: "2026-11-09T19:31:00.000Z",
  validoAte: "2026-11-09T20:01:00.000Z",
  pagamento: { tipo: "pix" },
  itens: [{ cervejaId: "a", nome: "Maré Alta", precoCentavos: 2490, quantidade: 1 }],
  subtotalCentavos: 2490,
  freteCentavos: 0,
  totalCentavos: 2490,
  historico: [],
  cliente: { nome: "Ana", telefone: "82999990000" },
};
const responder = (status: number, corpo?: unknown) =>
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({ status, ok: status < 400, json: async () => corpo }),
  );
afterEach(() => vi.unstubAllGlobals());

describe("listarFilaDoAdmin", () => {
  it("manda status e cursor codificados e devolve a página", async () => {
    responder(200, { pedidos: [linha], proximoCursor: "c1" });

    const r = await listarFilaDoAdmin("tok", { status: "pago", cursor: "a b" });

    expect(r).toEqual({ tipo: "ok", pedidos: [linha], proximoCursor: "c1" });
    expect(fetch).toHaveBeenCalledWith(
      "http://api.test/admin/pedidos?status=pago&cursor=a%20b",
      expect.objectContaining({ headers: { Authorization: "Bearer tok" } }),
    );
  });

  it("sem filtro chama a rota pura; 401, 500 e formato errado viram os tipos certos", async () => {
    responder(200, { pedidos: [], proximoCursor: null });
    await listarFilaDoAdmin("tok", {});
    expect(fetch).toHaveBeenCalledWith("http://api.test/admin/pedidos", expect.anything());
    responder(401);
    expect(await listarFilaDoAdmin("tok", {})).toEqual({ tipo: "sem-sessao" });
    responder(500);
    expect(await listarFilaDoAdmin("tok", {})).toEqual({ tipo: "erro" });
    responder(200, { pedidos: "x" });
    expect(await listarFilaDoAdmin("tok", {})).toEqual({ tipo: "erro" });
  });
});

describe("buscarPedidoDoAdmin", () => {
  it("lê o pedido com o cliente; id inválido e 404 são não-encontrado", async () => {
    responder(200, pedido);
    expect(await buscarPedidoDoAdmin("tok", ID)).toMatchObject({ tipo: "ok" });
    expect(await buscarPedidoDoAdmin("tok", "../x")).toEqual({ tipo: "nao-encontrado" });
    responder(404);
    expect(await buscarPedidoDoAdmin("tok", ID)).toEqual({ tipo: "nao-encontrado" });
  });
});

describe("avancarPedidoDoAdmin e cancelarPedidoDoAdmin", () => {
  it("faz POST na rota da ação, sem corpo, e devolve o pedido atualizado", async () => {
    responder(200, { ...pedido, status: "em-preparo" });

    const r = await avancarPedidoDoAdmin("tok", ID, "iniciar-preparo");

    expect(r).toMatchObject({ tipo: "ok" });
    expect(fetch).toHaveBeenCalledWith(
      `http://api.test/admin/pedidos/${ID}/iniciar-preparo`,
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("ORDER_STATUS_CONFLICT vira conflito; 429 vira limite; 404, 401 e 500 os tipos certos", async () => {
    responder(409, { code: "ORDER_STATUS_CONFLICT", message: "O pedido já mudou." });
    expect(await avancarPedidoDoAdmin("tok", ID, "saiu-para-entrega")).toEqual({
      tipo: "conflito",
      mensagem: "O pedido já mudou.",
    });
    responder(429);
    expect(await avancarPedidoDoAdmin("tok", ID, "marcar-como-entregue")).toEqual({
      tipo: "limite",
    });
    responder(404);
    expect(await avancarPedidoDoAdmin("tok", ID, "iniciar-preparo")).toEqual({
      tipo: "nao-encontrado",
    });
    responder(401);
    expect(await avancarPedidoDoAdmin("tok", ID, "iniciar-preparo")).toEqual({
      tipo: "sem-sessao",
    });
    responder(500);
    expect(await avancarPedidoDoAdmin("tok", ID, "iniciar-preparo")).toEqual({ tipo: "erro" });
  });

  it("cancelar manda o motivo em JSON e trata 409 como conflito", async () => {
    responder(200, { ...pedido, status: "cancelado" });
    await cancelarPedidoDoAdmin("tok", ID, "Cliente desistiu");
    expect(fetch).toHaveBeenCalledWith(
      `http://api.test/admin/pedidos/${ID}/cancelar`,
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ motivo: "Cliente desistiu" }),
        headers: { Authorization: "Bearer tok", "Content-Type": "application/json" },
      }),
    );
    responder(409, { code: "ORDER_STATUS_CONFLICT", message: "Não dá mais para cancelar." });
    expect(await cancelarPedidoDoAdmin("tok", ID, "x")).toMatchObject({ tipo: "conflito" });
  });
});
