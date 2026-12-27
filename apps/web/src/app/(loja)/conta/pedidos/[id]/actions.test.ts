import { beforeEach, describe, expect, it, vi } from "vitest";

const buscarCatalogo = vi.hoisted(() => vi.fn());
vi.mock("@/lib/catalogo/buscar", () => ({ buscarCatalogo }));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: vi.fn() }));

import { buscarDisponiveisAction } from "./actions";

describe("buscarDisponiveisAction", () => {
  beforeEach(() => buscarCatalogo.mockReset());

  it("pede só as disponíveis e devolve os cards", async () => {
    buscarCatalogo.mockResolvedValue({ ok: true, dados: { itens: [{ id: "a" }], total: 1 } });

    expect(await buscarDisponiveisAction()).toEqual({ tipo: "ok", cervejas: [{ id: "a" }] });
    expect(buscarCatalogo.mock.calls[0]?.[0]).toMatchObject({ disponiveis: true });
  });

  it("429 do catálogo vira 'limite'; qualquer outra falha vira 'erro'", async () => {
    buscarCatalogo.mockResolvedValueOnce({ ok: false, limite: true });
    expect(await buscarDisponiveisAction()).toEqual({ tipo: "limite" });

    buscarCatalogo.mockResolvedValueOnce({ ok: false });
    expect(await buscarDisponiveisAction()).toEqual({ tipo: "erro" });
  });
});
