import { afterEach, describe, expect, it, vi } from "vitest";
import { buscarCupons, criarCupom, definirAtivacao } from "./cupons";

vi.mock("@/lib/auth/config", () => ({ urlDaApi: () => "http://api.test" }));

const ID = "0f8fad5b-d9cb-469f-a165-70867728950e";
const cupom = {
  id: ID,
  codigo: "VERAO15",
  tipo: "percentual",
  valor: 15,
  validoAte: "2027-02-28",
  minimoCentavos: null,
  limiteDeUsos: null,
  ativo: true,
  usos: 0,
  situacao: "ativo",
};
const novo = { codigo: "VERAO15", tipo: "percentual", valor: 15, validoAte: "2027-02-28" } as const;
const responder = (status: number, corpo?: unknown) =>
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({ status, ok: status < 400, json: async () => corpo }),
  );
const chamada = () => vi.mocked(fetch).mock.calls[0] as [string, RequestInit];
afterEach(() => vi.unstubAllGlobals());

describe("buscarCupons", () => {
  it("lê GET /admin/cupons (lista direta) com o token, sem cache", async () => {
    responder(200, [cupom]);

    expect(await buscarCupons("tok")).toEqual({ tipo: "ok", cupons: [cupom] });
    const [url, opcoes] = chamada();
    expect(url).toBe("http://api.test/admin/cupons");
    expect(opcoes.cache).toBe("no-store");
    expect(opcoes.headers).toEqual({ Authorization: "Bearer tok" });
  });

  it.each([
    [401, "sem-sessao"],
    [403, "erro"],
    [500, "erro"],
  ])("status %i vira %s", async (status, tipo) => {
    responder(status);
    expect(await buscarCupons("tok")).toEqual({ tipo });
  });

  it("corpo fora do contrato e rede caída viram erro, sem lançar", async () => {
    responder(200, [{ id: 1 }]);
    expect(await buscarCupons("tok")).toEqual({ tipo: "erro" });

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("rede")));
    expect(await buscarCupons("tok")).toEqual({ tipo: "erro" });
  });
});

describe("criarCupom", () => {
  it("POST /admin/cupons em JSON, sem enviar ativo, e devolve o cupom criado", async () => {
    responder(201, cupom);

    expect(await criarCupom("tok", novo)).toEqual({ tipo: "ok", cupom });
    const [url, opcoes] = chamada();
    expect(url).toBe("http://api.test/admin/cupons");
    expect(opcoes.method).toBe("POST");
    expect(opcoes.body).toBe(JSON.stringify(novo));
  });

  it("400 no campo codigo vira 'codigo-em-uso'; outro 400 vira erro", async () => {
    responder(400, { details: [{ field: "codigo", message: "Código já em uso." }] });
    expect(await criarCupom("tok", novo)).toEqual({
      tipo: "codigo-em-uso",
      mensagem: "Código já em uso.",
    });

    responder(400, { details: [{ field: "valor", message: "x" }] });
    expect(await criarCupom("tok", novo)).toEqual({ tipo: "erro" });
  });

  it.each([
    [401, "sem-sessao"],
    [429, "limite"],
    [500, "erro"],
  ])("status %i vira %s", async (status, tipo) => {
    responder(status);
    expect(await criarCupom("tok", novo)).toEqual({ tipo });
  });
});

describe("definirAtivacao", () => {
  it("PATCH /admin/cupons/:id/ativacao só com { ativo }", async () => {
    responder(200, { ...cupom, ativo: false, situacao: "desativado" });

    const r = await definirAtivacao("tok", ID, false);

    expect(r).toMatchObject({ tipo: "ok", cupom: { situacao: "desativado" } });
    const [url, opcoes] = chamada();
    expect(url).toBe(`http://api.test/admin/cupons/${ID}/ativacao`);
    expect(opcoes.method).toBe("PATCH");
    expect(opcoes.body).toBe('{"ativo":false}');
  });

  it("404 vira 'nao-encontrado'; id que não é UUID nem sai daqui", async () => {
    responder(404);
    expect(await definirAtivacao("tok", ID, true)).toEqual({ tipo: "nao-encontrado" });

    responder(200, cupom);
    expect(await definirAtivacao("tok", "../x", true)).toEqual({ tipo: "nao-encontrado" });
    expect(fetch).not.toHaveBeenCalled();
  });
});
