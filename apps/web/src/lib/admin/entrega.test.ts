import { afterEach, describe, expect, it, vi } from "vitest";
import { buscarEntrega, salvarEntrega, simularEntrega } from "./entrega";

vi.mock("@/lib/auth/config", () => ({ urlDaApi: () => "http://api.test" }));

const origem = { cep: "57035000", rua: "Rua A", numero: "10", bairro: "Centro", cidade: "Maceió" };
const configuracoes = {
  origem,
  taxaBaseCentavos: 500,
  valorPorKmCentavos: 150,
  raioMaximoKm: 20,
  freteGratisMinimoCentavos: 15000,
};
const responder = (status: number, corpo?: unknown) =>
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({ status, ok: status < 400, json: async () => corpo }),
  );
afterEach(() => vi.unstubAllGlobals());

describe("buscarEntrega", () => {
  it("lê GET /admin/entrega com o token", async () => {
    responder(200, configuracoes);
    expect(await buscarEntrega("tok")).toEqual({ tipo: "ok", configuracoes });
    expect(fetch).toHaveBeenCalledWith(
      "http://api.test/admin/entrega",
      expect.objectContaining({ headers: { Authorization: "Bearer tok" } }),
    );
  });

  it("aceita a origem ainda não editada (null)", async () => {
    responder(200, { ...configuracoes, origem: null });
    expect(await buscarEntrega("tok")).toEqual({
      tipo: "ok",
      configuracoes: { ...configuracoes, origem: null },
    });
  });

  it.each([
    [401, "sem-sessao"],
    [500, "erro"],
  ])("status %i vira %s", async (status, tipo) => {
    responder(status);
    expect(await buscarEntrega("tok")).toEqual({ tipo });
  });

  it("corpo fora do contrato vira erro", async () => {
    responder(200, { taxaBaseCentavos: "x" });
    expect(await buscarEntrega("tok")).toEqual({ tipo: "erro" });
  });

  it("rede fora do ar vira erro", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("rede")));
    expect(await buscarEntrega("tok")).toEqual({ tipo: "erro" });
  });
});

describe("salvarEntrega", () => {
  it("envia PUT /admin/entrega e devolve o que ficou salvo", async () => {
    responder(200, configuracoes);
    expect(await salvarEntrega("tok", configuracoes)).toEqual({ tipo: "ok", configuracoes });
    expect(fetch).toHaveBeenCalledWith(
      "http://api.test/admin/entrega",
      expect.objectContaining({ method: "PUT", body: JSON.stringify(configuracoes) }),
    );
  });

  it.each([
    [401, { tipo: "sem-sessao" }],
    [400, { tipo: "invalido" }],
    [422, { tipo: "endereco-nao-localizado" }],
    [503, { tipo: "mapas-fora" }],
    [429, { tipo: "limite" }],
    [500, { tipo: "erro" }],
  ])("status %i vira %j", async (status, esperado) => {
    responder(status, {});
    expect(await salvarEntrega("tok", configuracoes)).toEqual(esperado);
  });
});

describe("simularEntrega", () => {
  const pedido = { destino: { tipo: "origem" as const }, subtotalCentavos: 9050 };

  it("envia POST /admin/entrega/simular e lê a simulação", async () => {
    const simulacao = { naArea: true, distanciaMetros: 5200, freteCentavos: 1550, gratis: false };
    responder(200, simulacao);
    expect(await simularEntrega("tok", pedido)).toEqual({ tipo: "ok", simulacao });
    expect(fetch).toHaveBeenCalledWith(
      "http://api.test/admin/entrega/simular",
      expect.objectContaining({ method: "POST", body: JSON.stringify(pedido) }),
    );
  });

  it("fora da área, com a distância", async () => {
    const simulacao = { naArea: false, distanciaMetros: 30000 };
    responder(200, simulacao);
    expect(await simularEntrega("tok", pedido)).toEqual({ tipo: "ok", simulacao });
  });

  it.each([
    [401, { tipo: "sem-sessao" }],
    [422, { tipo: "endereco-nao-localizado" }],
    [503, { tipo: "mapas-fora" }],
    [429, { tipo: "limite" }],
    [500, { tipo: "erro" }],
  ])("status %i vira %j", async (status, esperado) => {
    responder(status, {});
    expect(await simularEntrega("tok", pedido)).toEqual(esperado);
  });
});
