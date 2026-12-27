import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buscarFreteGratisMinimo } from "./frete-gratis";

const config = {
  taxaBaseCentavos: 500,
  valorPorKmCentavos: 150,
  raioMaximoMetros: 20000,
  freteGratisMinimoCentavos: 15000,
};

describe("buscarFreteGratisMinimo", () => {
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

  it("pede GET /entrega/configuracao sem cache e devolve o mínimo do frete grátis em centavos", async () => {
    fetchFalso.mockResolvedValue(new Response(JSON.stringify(config), { status: 200 }));

    expect(await buscarFreteGratisMinimo()).toBe(15000);

    const [url, opcoes] = fetchFalso.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://api.test/entrega/configuracao");
    expect(opcoes.cache).toBe("no-store");
  });

  it("erro da API, corpo fora do contrato e rede caída viram null, sem lançar", async () => {
    fetchFalso.mockResolvedValueOnce(new Response("{}", { status: 503 }));
    expect(await buscarFreteGratisMinimo()).toBeNull();

    fetchFalso.mockResolvedValueOnce(new Response(JSON.stringify({ x: 1 }), { status: 200 }));
    expect(await buscarFreteGratisMinimo()).toBeNull();

    fetchFalso.mockRejectedValueOnce(new Error("rede"));
    expect(await buscarFreteGratisMinimo()).toBeNull();
  });

  it("API lenta não segura a página: passado o prazo curto (3 s) a busca é abortada e vira null", async () => {
    vi.useFakeTimers();
    try {
      fetchFalso.mockImplementation(
        (_url: string, opcoes: RequestInit) =>
          new Promise((_resolve, rejeitar) => {
            opcoes.signal?.addEventListener("abort", () => rejeitar(new Error("abortada")));
          }),
      );
      const busca = buscarFreteGratisMinimo();

      await vi.advanceTimersByTimeAsync(3000);

      expect(await busca).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});
