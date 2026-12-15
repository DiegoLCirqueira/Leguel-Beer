import { beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken, salvar, simular } = vi.hoisted(() => ({
  lerToken: vi.fn(),
  salvar: vi.fn(),
  simular: vi.fn(),
}));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken }));
vi.mock("@/lib/admin/entrega", () => ({ salvarEntrega: salvar, simularEntrega: simular }));

import { salvarEntregaAction, simularEntregaAction } from "./actions";

const configuracoes = {
  origem: { cep: "57035-000", rua: "Rua A", numero: "10", bairro: "Centro", cidade: "Maceió" },
  taxaBaseCentavos: 500,
  valorPorKmCentavos: 150,
  raioMaximoKm: 20,
  freteGratisMinimoCentavos: 15000,
};

beforeEach(() => {
  vi.clearAllMocks();
  lerToken.mockResolvedValue("tok");
});

describe("salvarEntregaAction", () => {
  it("sem sessão não chama a API", async () => {
    lerToken.mockResolvedValue(undefined);
    expect(await salvarEntregaAction(configuracoes)).toEqual({ tipo: "sem-sessao" });
    expect(salvar).not.toHaveBeenCalled();
  });

  it("entrada fora da faixa não chama a API", async () => {
    expect(await salvarEntregaAction({ ...configuracoes, raioMaximoKm: 500 })).toEqual({
      tipo: "invalido",
    });
    expect(salvar).not.toHaveBeenCalled();
  });

  it("campo a mais (coordenadas) não chama a API", async () => {
    expect(await salvarEntregaAction({ ...configuracoes, latitude: 1 })).toEqual({
      tipo: "invalido",
    });
    expect(salvar).not.toHaveBeenCalled();
  });

  it("entrada válida vai à API com o token, com o CEP só em dígitos", async () => {
    salvar.mockResolvedValue({ tipo: "ok" });
    await salvarEntregaAction(configuracoes);
    expect(salvar).toHaveBeenCalledWith(
      "tok",
      expect.objectContaining({ origem: expect.objectContaining({ cep: "57035000" }) }),
    );
  });
});

describe("simularEntregaAction", () => {
  it("sem sessão não chama a API", async () => {
    lerToken.mockResolvedValue(undefined);
    expect(await simularEntregaAction({})).toEqual({ tipo: "sem-sessao" });
    expect(simular).not.toHaveBeenCalled();
  });

  it("subtotal negativo não chama a API", async () => {
    expect(
      await simularEntregaAction({ destino: { tipo: "origem" }, subtotalCentavos: -1 }),
    ).toEqual({ tipo: "invalido" });
    expect(simular).not.toHaveBeenCalled();
  });

  it("entrada válida vai à API", async () => {
    simular.mockResolvedValue({ tipo: "ok" });
    const pedido = { destino: { tipo: "origem" }, subtotalCentavos: 9050 };
    await simularEntregaAction(pedido);
    expect(simular).toHaveBeenCalledWith("tok", pedido);
  });
});
