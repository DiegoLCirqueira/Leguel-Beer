import { afterEach, describe, expect, it, vi } from "vitest";
import { apagarCategoria, buscarCategorias, criarCategoria, editarCategoria } from "./categorias";

vi.mock("@/lib/auth/config", () => ({ urlDaApi: () => "http://api.test" }));

const ID = "0f8fad5b-d9cb-469f-a165-70867728950e";
const categoria = {
  id: ID,
  slug: "ipa",
  nome: "IPAs",
  ordem: 1,
  totalDeCervejas: 3,
  cervejasAtivas: 2,
};
const responder = (status: number, corpo?: unknown) =>
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({ status, ok: status < 400, json: async () => corpo }),
  );
afterEach(() => vi.unstubAllGlobals());

describe("buscarCategorias", () => {
  it("lê GET /admin/categorias com o token", async () => {
    responder(200, { categorias: [categoria] });

    expect(await buscarCategorias("tok")).toEqual({ tipo: "ok", categorias: [categoria] });
    expect(fetch).toHaveBeenCalledWith(
      "http://api.test/admin/categorias",
      expect.objectContaining({ headers: { Authorization: "Bearer tok" } }),
    );
  });

  it.each([
    [401, "sem-sessao"],
    [500, "erro"],
  ])("status %i vira %s", async (status, tipo) => {
    responder(status);
    expect(await buscarCategorias("tok")).toEqual({ tipo });
  });

  it("corpo fora do contrato e rede caída viram erro, sem lançar", async () => {
    responder(200, { categorias: [{ id: 1 }] });
    expect(await buscarCategorias("tok")).toEqual({ tipo: "erro" });

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("rede")));
    expect(await buscarCategorias("tok")).toEqual({ tipo: "erro" });
  });
});

describe("criarCategoria", () => {
  it("POST /admin/categorias com o corpo em JSON e devolve a categoria criada", async () => {
    responder(201, categoria);

    expect(await criarCategoria("tok", { nome: "IPAs", ordem: 1 })).toEqual({
      tipo: "ok",
      categoria,
    });
    const [url, opcoes] = vi.mocked(fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://api.test/admin/categorias");
    expect(opcoes.method).toBe("POST");
    expect(opcoes.body).toBe(JSON.stringify({ nome: "IPAs", ordem: 1 }));
  });

  it("409 vira 'recusado' com a mensagem da API; 429 vira limite; 401 sem sessão", async () => {
    responder(409, {
      code: "CATEGORY_NAME_TAKEN",
      message: "Já existe uma categoria com este nome.",
    });
    expect(await criarCategoria("tok", { nome: "IPAs" })).toEqual({
      tipo: "recusado",
      mensagem: "Já existe uma categoria com este nome.",
    });

    responder(429);
    expect(await criarCategoria("tok", { nome: "IPAs" })).toEqual({ tipo: "limite" });

    responder(401);
    expect(await criarCategoria("tok", { nome: "IPAs" })).toEqual({ tipo: "sem-sessao" });
  });
});

describe("editarCategoria", () => {
  it("PATCH /admin/categorias/:id só com o que mudou", async () => {
    responder(200, { ...categoria, nome: "Novas IPAs" });

    const r = await editarCategoria("tok", ID, { nome: "Novas IPAs" });

    expect(r).toMatchObject({ tipo: "ok", categoria: { nome: "Novas IPAs" } });
    const [url, opcoes] = vi.mocked(fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`http://api.test/admin/categorias/${ID}`);
    expect(opcoes.method).toBe("PATCH");
    expect(opcoes.body).toBe(JSON.stringify({ nome: "Novas IPAs" }));
  });

  it("id que não é UUID não chama a API; 404 vira nao-encontrada; 409 vira recusado", async () => {
    responder(200, categoria);
    expect(await editarCategoria("tok", "../x", { ordem: 2 })).toEqual({ tipo: "nao-encontrada" });
    expect(fetch).not.toHaveBeenCalled();

    responder(404);
    expect(await editarCategoria("tok", ID, { ordem: 2 })).toEqual({ tipo: "nao-encontrada" });

    responder(409, { message: "Já existe uma categoria com este nome." });
    expect(await editarCategoria("tok", ID, { nome: "X" })).toEqual({
      tipo: "recusado",
      mensagem: "Já existe uma categoria com este nome.",
    });
  });
});

describe("apagarCategoria", () => {
  it("DELETE /admin/categorias/:id: 204 vira ok", async () => {
    responder(204);

    expect(await apagarCategoria("tok", ID)).toEqual({ tipo: "ok" });
    const [url, opcoes] = vi.mocked(fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`http://api.test/admin/categorias/${ID}`);
    expect(opcoes.method).toBe("DELETE");
  });

  it("409 CATEGORY_HAS_BEERS vira recusado com a mensagem; 404 já apagada vira nao-encontrada", async () => {
    responder(409, {
      code: "CATEGORY_HAS_BEERS",
      message: "A categoria IPAs ainda tem 3 cervejas.",
    });
    expect(await apagarCategoria("tok", ID)).toEqual({
      tipo: "recusado",
      mensagem: "A categoria IPAs ainda tem 3 cervejas.",
    });

    responder(404);
    expect(await apagarCategoria("tok", ID)).toEqual({ tipo: "nao-encontrada" });
  });

  it("id que não é UUID não chama a API", async () => {
    responder(204);

    expect(await apagarCategoria("tok", "../admin")).toEqual({ tipo: "nao-encontrada" });
    expect(fetch).not.toHaveBeenCalled();
  });
});
