import { afterEach, describe, expect, it, vi } from "vitest";
import { ajustarEstoque, buscarEstoque, buscarHistoricoDoEstoque } from "./estoque";

vi.mock("@/lib/auth/config", () => ({ urlDaApi: () => "http://api.test" }));

const ID = "0f8fad5b-d9cb-469f-a165-70867728950e";
const item = {
  cervejaId: ID,
  nome: "Maré Alta",
  fisico: 10,
  reservado: 2,
  disponivel: 8,
  minimo: 5,
  baixo: false,
};
const responder = (status: number, corpo?: unknown) =>
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({ status, ok: status < 400, json: async () => corpo }),
  );
afterEach(() => vi.unstubAllGlobals());

describe("buscarEstoque", () => {
  it("lê GET /admin/estoque com o token", async () => {
    responder(200, { itens: [item] });

    expect(await buscarEstoque("tok")).toEqual({ tipo: "ok", itens: [item] });
    expect(fetch).toHaveBeenCalledWith(
      "http://api.test/admin/estoque",
      expect.objectContaining({ headers: { Authorization: "Bearer tok" } }),
    );
  });

  it.each([
    [401, "sem-sessao"],
    [500, "erro"],
  ])("status %i vira %s", async (status, tipo) => {
    responder(status);
    expect(await buscarEstoque("tok")).toEqual({ tipo });
  });

  it("formato inesperado e falha de rede viram erro", async () => {
    responder(200, { itens: [{ nome: "x" }] });
    expect(await buscarEstoque("tok")).toEqual({ tipo: "erro" });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("rede")));
    expect(await buscarEstoque("tok")).toEqual({ tipo: "erro" });
  });
});

describe("buscarHistoricoDoEstoque", () => {
  it("lê os movimentos da cerveja, com o cursor codificado", async () => {
    responder(200, { movimentos: [], proximoCursor: null });

    const r = await buscarHistoricoDoEstoque("tok", ID, "a b");

    expect(r).toEqual({ tipo: "ok", movimentos: [], proximoCursor: null });
    expect(fetch).toHaveBeenCalledWith(
      `http://api.test/admin/estoque/${ID}/movimentos?cursor=a%20b`,
      expect.anything(),
    );
  });

  it("id que não é UUID é não-encontrado, sem chamar a API; 404 também", async () => {
    responder(404);
    expect(await buscarHistoricoDoEstoque("tok", "../x")).toEqual({ tipo: "nao-encontrado" });
    expect(fetch).not.toHaveBeenCalled();
    expect(await buscarHistoricoDoEstoque("tok", ID)).toEqual({ tipo: "nao-encontrado" });
  });
});

describe("ajustarEstoque", () => {
  const ajuste = { tipo: "entrada", quantidade: 5, motivo: "Produção" } as const;

  it("faz POST do ajuste com o corpo em JSON", async () => {
    responder(201, {});

    expect(await ajustarEstoque("tok", ID, ajuste)).toEqual({ tipo: "ok" });
    expect(fetch).toHaveBeenCalledWith(
      `http://api.test/admin/estoque/${ID}/ajustes`,
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify(ajuste),
        headers: { Authorization: "Bearer tok", "Content-Type": "application/json" },
      }),
    );
  });

  it("422 devolve a mensagem da API; 401, 404 e 500 viram os tipos certos", async () => {
    responder(422, {
      code: "STOCK_NEGATIVE",
      message: "O estoque físico não pode ficar negativo.",
    });
    expect(await ajustarEstoque("tok", ID, ajuste)).toEqual({
      tipo: "recusado",
      mensagem: "O estoque físico não pode ficar negativo.",
    });
    responder(401);
    expect(await ajustarEstoque("tok", ID, ajuste)).toEqual({ tipo: "sem-sessao" });
    responder(404);
    expect(await ajustarEstoque("tok", ID, ajuste)).toEqual({ tipo: "nao-encontrado" });
    responder(500);
    expect(await ajustarEstoque("tok", ID, ajuste)).toEqual({ tipo: "erro" });
  });

  it("429 (limite de escritas) vira limite, sem virar erro genérico", async () => {
    responder(429, { code: "TOO_MANY_REQUESTS", message: "Muitas requisições." });

    expect(await ajustarEstoque("tok", ID, ajuste)).toEqual({ tipo: "limite" });
  });
});
