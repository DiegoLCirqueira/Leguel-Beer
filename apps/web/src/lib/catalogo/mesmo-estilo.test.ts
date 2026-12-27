import type { CervejaCard } from "@leguele/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buscarDoMesmoEstilo } from "./mesmo-estilo";

const card = (slug: string, extra: Partial<CervejaCard> = {}): CervejaCard => ({
  id: slug,
  slug,
  nome: slug,
  estilo: "American IPA",
  categoria: { slug: "ipa", nome: "IPAs", ordem: 1 },
  teorAlcoolico: 6.5,
  ibu: 65,
  volumeMl: 330,
  precoCentavos: 3200,
  destaque: false,
  quantidadeDisponivel: 5,
  esgotada: false,
  imagemUrl: null,
  cadastradaEm: "2026-10-01T10:00:00.000Z",
  ...extra,
});
const resposta = (itens: CervejaCard[]) =>
  new Response(JSON.stringify({ itens, total: itens.length, categorias: [] }), { status: 200 });

describe("buscarDoMesmoEstilo", () => {
  const fetchFalso = vi.fn();
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchFalso);
    vi.stubEnv("API_URL", "http://api.test");
  });
  afterEach(() => {
    fetchFalso.mockReset();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("pede o catálogo da categoria, só disponíveis, e tira a própria cerveja", async () => {
    fetchFalso.mockResolvedValue(resposta([card("mare-alta"), card("onda"), card("ressaca")]));

    const itens = await buscarDoMesmoEstilo("ipa", "mare-alta");

    expect(itens.map((c) => c.slug)).toEqual(["onda", "ressaca"]);
    const [url] = fetchFalso.mock.calls[0] as [string];
    expect(url).toBe("http://api.test/catalogo?categoria=ipa&disponiveis=true");
  });

  it("devolve no máximo 4 sugestões", async () => {
    fetchFalso.mockResolvedValue(resposta(["a", "b", "c", "d", "e", "f"].map((s) => card(s))));

    expect(await buscarDoMesmoEstilo("ipa", "mare-alta")).toHaveLength(4);
  });

  it("erro da API, corpo fora do contrato e rede caída viram lista vazia, sem lançar", async () => {
    fetchFalso.mockResolvedValueOnce(new Response("{}", { status: 503 }));
    expect(await buscarDoMesmoEstilo("ipa", "x")).toEqual([]);

    fetchFalso.mockResolvedValueOnce(new Response(JSON.stringify({ x: 1 }), { status: 200 }));
    expect(await buscarDoMesmoEstilo("ipa", "x")).toEqual([]);

    fetchFalso.mockRejectedValueOnce(new Error("rede"));
    expect(await buscarDoMesmoEstilo("ipa", "x")).toEqual([]);
  });

  it("API lenta: aos 3 s a busca é abortada e vira lista vazia", async () => {
    vi.useFakeTimers();
    try {
      fetchFalso.mockImplementation(
        (_url: string, opcoes: RequestInit) =>
          new Promise((_ok, rejeitar) => {
            opcoes.signal?.addEventListener("abort", () => rejeitar(new Error("abortada")));
          }),
      );
      const busca = buscarDoMesmoEstilo("ipa", "x");
      await vi.advanceTimersByTimeAsync(3000);
      expect(await busca).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });
});
