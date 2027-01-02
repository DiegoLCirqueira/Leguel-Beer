import { beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken, criar, definir } = vi.hoisted(() => ({
  lerToken: vi.fn(),
  criar: vi.fn(),
  definir: vi.fn(),
}));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken }));
vi.mock("@/lib/admin/cupons", () => ({ criarCupom: criar, definirAtivacao: definir }));

import { criarCupomAction, definirAtivacaoAction } from "./actions";

const ID = "0f8fad5b-d9cb-469f-a165-70867728950e";
const novo = { codigo: "VERAO15", tipo: "percentual", valor: 15, validoAte: "2027-02-28" };

beforeEach(() => {
  lerToken.mockResolvedValue("tok");
  criar.mockReset().mockResolvedValue({ tipo: "ok" });
  definir.mockReset().mockResolvedValue({ tipo: "ok" });
});

describe("criarCupomAction", () => {
  it("valida de novo no servidor, normaliza o código e repassa com o token", async () => {
    expect(await criarCupomAction({ ...novo, codigo: " verao15 " })).toEqual({ tipo: "ok" });
    expect(criar).toHaveBeenCalledWith("tok", novo);
  });

  it("corpo inválido (percentual 91, ativo no corpo) não chega à API", async () => {
    expect(await criarCupomAction({ ...novo, valor: 91 })).toEqual({ tipo: "erro" });
    expect(await criarCupomAction({ ...novo, ativo: false })).toEqual({ tipo: "erro" });
    expect(criar).not.toHaveBeenCalled();
  });

  it("sem sessão não chama a API", async () => {
    lerToken.mockResolvedValue(undefined);
    expect(await criarCupomAction(novo)).toEqual({ tipo: "sem-sessao" });
    expect(criar).not.toHaveBeenCalled();
  });
});

describe("definirAtivacaoAction", () => {
  it("repassa id e ativo com o token", async () => {
    expect(await definirAtivacaoAction(ID, false)).toEqual({ tipo: "ok" });
    expect(definir).toHaveBeenCalledWith("tok", ID, false);
  });

  it("valor que não é booleano ou falta de sessão não chegam à API", async () => {
    expect(await definirAtivacaoAction(ID, "false")).toEqual({ tipo: "erro" });
    lerToken.mockResolvedValue(undefined);
    expect(await definirAtivacaoAction(ID, true)).toEqual({ tipo: "sem-sessao" });
    expect(definir).not.toHaveBeenCalled();
  });
});
