import { beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken } = vi.hoisted(() => ({ lerToken: vi.fn() }));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken }));
vi.mock("@/lib/auth/config", () => ({ urlDaApi: () => "http://api.test" }));

import { GET } from "./route";

const TOKEN = "token-secreto-123";
const exportacao = {
  versao: 2,
  geradoEm: "2026-12-27T12:00:00.000Z",
  conta: {
    id: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    email: "ana@leguele.test",
    nome: "Ana Souza",
    telefone: null,
    dataNascimento: "1992-03-15",
    papel: "cliente",
    aceite: { termosVersao: "1", privacidadeVersao: "1", aceitoEm: "2026-11-01T10:00:00.000Z" },
  },
  enderecos: [],
  geladeira: { itens: [] },
  pedidos: [],
};
const CORPO = JSON.stringify(exportacao);
const DISPOSICAO = 'attachment; filename="leguele-meus-dados.json"';

const PEDIDO = (cabecalhos: Record<string, string> = {}) =>
  new Request("http://localhost/conta/dados/baixar", { headers: cabecalhos });

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);

const api = (status: number, corpo = CORPO, cabecalhos: Record<string, string> = {}) =>
  fetchMock.mockResolvedValue(new Response(corpo, { status, headers: cabecalhos }));

beforeEach(() => {
  fetchMock.mockReset();
  lerToken.mockResolvedValue(TOKEN);
  api(200, CORPO, { "Content-Disposition": DISPOSICAO, "Content-Type": "application/json" });
});

describe("GET /conta/dados/baixar", () => {
  it("sem sessão responde 401 e nem chama a API", async () => {
    lerToken.mockResolvedValue(undefined);

    const r = await GET(PEDIDO());

    expect(r.status).toBe(401);
    expect(await r.json()).toEqual({ erro: "sem-sessao" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("pede GET /me/dados com o token no servidor, sem cache, e repassa o arquivo como veio", async () => {
    const r = await GET(PEDIDO());

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://api.test/me/dados");
    expect(init.headers).toEqual({ Authorization: `Bearer ${TOKEN}` });
    expect(init.cache).toBe("no-store");
    expect(r.status).toBe(200);
    expect(await r.text()).toBe(CORPO);
    expect(r.headers.get("Content-Disposition")).toBe(DISPOSICAO);
    expect(r.headers.get("Cache-Control")).toBe("no-store");
    expect(r.headers.get("Content-Type")).toMatch(/application\/json/);
  });

  it("repassa o Content-Disposition que a API mandou (não o padrão)", async () => {
    api(200, CORPO, { "Content-Disposition": 'attachment; filename="outro-nome.json"' });

    const r = await GET(PEDIDO());

    expect(r.headers.get("Content-Disposition")).toBe('attachment; filename="outro-nome.json"');
  });

  it.each([
    'attachment; filename="../../x y.json"',
    'attachment; filename="a/b.json"',
    "inline",
    'attachment; filename="ok.json"; extra="<script>"',
  ])(
    "nome de arquivo fora de [\\w.-] (%s) é trocado, no servidor, pelo padrão",
    async (cabecalho) => {
      api(200, CORPO, { "Content-Disposition": cabecalho });

      const r = await GET(PEDIDO());

      const saida = r.headers.get("Content-Disposition");
      if (cabecalho.includes('filename="ok.json"'))
        expect(saida).toBe('attachment; filename="ok.json"');
      else expect(saida).toBe(DISPOSICAO);
    },
  );

  it("só um pedido da própria origem gasta o limite: Sec-Fetch-Site de outro site, mesmo site ou nenhum é 403 e nem chama a API", async () => {
    for (const site of ["cross-site", "same-site", "none"]) {
      const r = await GET(PEDIDO({ "Sec-Fetch-Site": site }));
      expect(r.status).toBe(403);
      expect(await r.json()).toEqual({ erro: "origem" });
      expect(r.headers.get("Cache-Control")).toBe("no-store");
    }
    expect(fetchMock).not.toHaveBeenCalled();
    expect(lerToken).not.toHaveBeenCalled();
  });

  it("Sec-Fetch-Site same-origin passa; sem o cabeçalho (cliente que não o envia) também passa", async () => {
    expect((await GET(PEDIDO({ "Sec-Fetch-Site": "same-origin" }))).status).toBe(200);
    api(200); // o corpo de uma Response só se lê uma vez
    expect((await GET(PEDIDO())).status).toBe(200);
  });

  it("sem Content-Disposition da API, usa o nome de arquivo padrão", async () => {
    api(200);

    const r = await GET(PEDIDO());

    expect(r.headers.get("Content-Disposition")).toBe(DISPOSICAO);
  });

  it("o token nunca vai na resposta (corpo nem cabeçalhos)", async () => {
    const r = await GET(PEDIDO());

    expect(await r.text()).not.toContain(TOKEN);
    expect(JSON.stringify([...r.headers.entries()])).not.toContain(TOKEN);
  });

  it.each([
    [401, 401, "sem-sessao"],
    [404, 404, "sem-perfil"],
    [429, 429, "limite"],
    [500, 502, "erro"],
  ])(
    "a API respondendo %i vira %i com erro '%s' e sem repassar o corpo",
    async (de, para, erro) => {
      api(de, '{"message":"detalhe interno"}');

      const r = await GET(PEDIDO());

      expect(r.status).toBe(para);
      expect(await r.json()).toEqual({ erro });
      expect(r.headers.get("Cache-Control")).toBe("no-store");
      expect(r.headers.get("Content-Disposition")).toBeNull();
    },
  );

  it("API fora do ar, ou resposta fora do formato, é 502 'erro' (nunca repassa o que não conferiu)", async () => {
    fetchMock.mockRejectedValue(new Error("rede"));
    const fora = await GET(PEDIDO());
    expect(fora.status).toBe(502);
    expect(await fora.json()).toEqual({ erro: "erro" });

    api(200, JSON.stringify({ ...exportacao, versao: 3 }));
    const versaoNova = await GET(PEDIDO());
    expect(versaoNova.status).toBe(502);

    api(200, "isto não é json");
    expect((await GET(PEDIDO())).status).toBe(502);
  });
});
