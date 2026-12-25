import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buscarCervejaDoAdmin,
  criarCerveja,
  editarCerveja,
  enviarFotoDaCerveja,
  listarCervejasDoAdmin,
} from "./cervejas";

vi.mock("@/lib/auth/config", () => ({ urlDaApi: () => "http://api.test" }));

const ID = "0f8fad5b-d9cb-469f-a165-70867728950e";
const cerveja = {
  id: ID,
  slug: "mare-alta",
  nome: "Maré Alta",
  categoria: { slug: "ipa", nome: "IPAs" },
  estilo: "American IPA",
  descricao: null,
  notasDeSabor: null,
  precoCentavos: 2490,
  precoAnteriorCentavos: null,
  volumeMl: 500,
  teorAlcoolico: 6.5,
  ibu: 40,
  estoqueFisico: 10,
  estoqueMinimo: 6,
  destaque: false,
  ativa: true,
  imagemUrl: null,
  cadastradaEm: "2026-11-01T12:00:00.000Z",
};
const responder = (status: number, corpo?: unknown) =>
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({ status, ok: status < 400, json: async () => corpo }),
  );
afterEach(() => vi.unstubAllGlobals());

describe("listarCervejasDoAdmin", () => {
  it("manda busca e estado na consulta, codificados, e devolve as cervejas", async () => {
    responder(200, { cervejas: [cerveja] });

    const r = await listarCervejasDoAdmin("tok", { busca: "maré alta", estado: "ativas" });

    expect(r).toEqual({ tipo: "ok", cervejas: [cerveja] });
    expect(fetch).toHaveBeenCalledWith(
      "http://api.test/admin/cervejas?busca=mar%C3%A9%20alta&estado=ativas",
      expect.objectContaining({ headers: { Authorization: "Bearer tok" } }),
    );
  });

  it("sem filtros chama a rota pura; 401 e 500 viram os tipos certos", async () => {
    responder(200, { cervejas: [] });
    await listarCervejasDoAdmin("tok", {});
    expect(fetch).toHaveBeenCalledWith("http://api.test/admin/cervejas", expect.anything());
    responder(401);
    expect(await listarCervejasDoAdmin("tok", {})).toEqual({ tipo: "sem-sessao" });
    responder(500);
    expect(await listarCervejasDoAdmin("tok", {})).toEqual({ tipo: "erro" });
  });
});

describe("buscarCervejaDoAdmin", () => {
  it("lê uma cerveja; id inválido e 404 são não-encontrado", async () => {
    responder(200, cerveja);
    expect(await buscarCervejaDoAdmin("tok", ID)).toEqual({ tipo: "ok", cerveja });
    expect(await buscarCervejaDoAdmin("tok", "../x")).toEqual({ tipo: "nao-encontrado" });
    responder(404);
    expect(await buscarCervejaDoAdmin("tok", ID)).toEqual({ tipo: "nao-encontrado" });
  });
});

const dados = {
  nome: "Maré Alta",
  categoriaSlug: "ipa",
  estilo: "American IPA",
  precoCentavos: 2490,
  volumeMl: 500,
  teorAlcoolico: 6.5,
  ibu: 40,
  estoqueMinimo: 6,
  destaque: false,
  ativa: true,
};

describe("criarCerveja e editarCerveja", () => {
  it("criar faz POST e devolve a cerveja; editar faz PUT no id", async () => {
    responder(201, cerveja);
    expect(await criarCerveja("tok", { ...dados, estoqueInicial: 12 })).toEqual({
      tipo: "ok",
      cerveja,
    });
    expect(fetch).toHaveBeenCalledWith(
      "http://api.test/admin/cervejas",
      expect.objectContaining({ method: "POST" }),
    );
    responder(200, cerveja);
    await editarCerveja("tok", ID, dados);
    expect(fetch).toHaveBeenCalledWith(
      `http://api.test/admin/cervejas/${ID}`,
      expect.objectContaining({ method: "PUT", body: JSON.stringify(dados) }),
    );
  });

  it("409 e 422 devolvem a mensagem da API como recusa; 500 vira erro", async () => {
    responder(409, { code: "CATEGORY_FULL", message: "A categoria IPA já tem 4 cervejas ativas." });
    expect(await criarCerveja("tok", { ...dados, estoqueInicial: 0 })).toEqual({
      tipo: "recusado",
      mensagem: "A categoria IPA já tem 4 cervejas ativas.",
    });
    responder(500);
    expect(await editarCerveja("tok", ID, dados)).toEqual({ tipo: "erro" });
  });

  it("429 (limite de escritas) vira limite ao criar e ao editar", async () => {
    responder(429, { code: "TOO_MANY_REQUESTS", message: "Muitas requisições." });
    expect(await criarCerveja("tok", { ...dados, estoqueInicial: 0 })).toEqual({ tipo: "limite" });

    responder(429, { code: "TOO_MANY_REQUESTS", message: "Muitas requisições." });
    expect(await editarCerveja("tok", ID, dados)).toEqual({ tipo: "limite" });
  });
});

describe("enviarFotoDaCerveja", () => {
  const webp = (() => {
    const b = new Uint8Array(20);
    b.set([0x52, 0x49, 0x46, 0x46, 12, 0, 0, 0, 0x57, 0x45, 0x42, 0x50], 0);
    return b;
  })();
  const ambiente = { SUPABASE_URL: "http://supa.test", SUPABASE_ANON_KEY: "anon" };

  it("recusa antes de enviar o que não é WebP ou passa de 40 KB", async () => {
    responder(200, {});
    expect(await enviarFotoDaCerveja("tok", ID, new Uint8Array([1, 2, 3]), ambiente)).toEqual({
      tipo: "recusado",
      mensagem: "A foto precisa ser um WebP de até 40 KB.",
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("pede o caminho, grava no bucket privado com a sessão e pede a publicação", async () => {
    const caminho = "11111111-1111-4111-8111-111111111111.webp";
    const chamadas: [string, RequestInit][] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init: RequestInit) => {
        chamadas.push([url, init]);
        if (url.endsWith("/foto/caminho"))
          return {
            ok: true,
            status: 201,
            json: async () => ({ caminho, expiraEm: "2026-11-01T12:10:00.000Z" }),
          };
        if (url.includes("/storage/v1/object/"))
          return { ok: true, status: 200, json: async () => ({}) };
        return { ok: true, status: 200, json: async () => cerveja };
      }),
    );

    const r = await enviarFotoDaCerveja("tok", ID, webp.slice(0, 20), ambiente);

    expect(r).toEqual({ tipo: "ok" });
    expect(chamadas.map(([u]) => u)).toEqual([
      "http://api.test/admin/cervejas/foto/caminho",
      `http://supa.test/storage/v1/object/cervejas-envio/${caminho}`,
      `http://api.test/admin/cervejas/${ID}/foto`,
    ]);
    const envio = chamadas[1]![1];
    expect(envio.method).toBe("POST");
    expect(envio.headers).toMatchObject({
      Authorization: "Bearer tok",
      apikey: "anon",
      "Content-Type": "image/webp",
      "x-upsert": "false",
    });
    expect(chamadas[2]![1].body).toBe(JSON.stringify({ caminho }));
  });

  it("sem SUPABASE_URL ou chave, devolve erro sem chamar nada", async () => {
    responder(200, {});
    expect(await enviarFotoDaCerveja("tok", ID, webp, {})).toEqual({ tipo: "erro" });
    expect(fetch).not.toHaveBeenCalled();
  });

  describe("falhas do armazenamento", () => {
    const caminho = "11111111-1111-4111-8111-111111111111.webp";
    const aposStorage = (statusDoStorage: number | "rede") =>
      vi.stubGlobal(
        "fetch",
        vi.fn(async (url: string) => {
          if (url.endsWith("/foto/caminho"))
            return {
              ok: true,
              status: 201,
              json: async () => ({ caminho, expiraEm: "2026-11-01T12:10:00.000Z" }),
            };
          if (url.includes("/storage/v1/object/")) {
            if (statusDoStorage === "rede") throw new Error("rede");
            return { ok: false, status: statusDoStorage, json: async () => ({}) };
          }
          return { ok: true, status: 200, json: async () => cerveja };
        }),
      );
    const bytes = new Uint8Array(20);
    bytes.set([0x52, 0x49, 0x46, 0x46, 12, 0, 0, 0, 0x57, 0x45, 0x42, 0x50], 0);
    const ambiente = { SUPABASE_URL: "http://supa.test", SUPABASE_ANON_KEY: "anon" };

    it.each([401, 403])("storage %i (sessão sem permissão) vira sem-sessao", async (status) => {
      aposStorage(status);
      expect(await enviarFotoDaCerveja("tok", ID, bytes, ambiente)).toEqual({ tipo: "sem-sessao" });
    });

    it("storage 429 (limite de envios) vira limite, sem virar 'indisponível'", async () => {
      aposStorage(429);
      expect(await enviarFotoDaCerveja("tok", ID, bytes, ambiente)).toEqual({ tipo: "limite" });
    });

    it("429 ao emitir o caminho ou ao publicar a foto também vira limite", async () => {
      const respostas = (emissao: number, publicacao: number) =>
        vi.stubGlobal(
          "fetch",
          vi.fn(async (url: string) => {
            if (url.endsWith("/foto/caminho"))
              return {
                ok: emissao < 300,
                status: emissao,
                json: async () => ({ caminho, expiraEm: "2026-11-01T12:10:00.000Z" }),
              };
            if (url.includes("/storage/v1/object/"))
              return { ok: true, status: 200, json: async () => ({}) };
            return { ok: publicacao < 300, status: publicacao, json: async () => ({}) };
          }),
        );
      respostas(429, 200);
      expect(await enviarFotoDaCerveja("tok", ID, bytes, ambiente)).toEqual({ tipo: "limite" });
      respostas(201, 429);
      expect(await enviarFotoDaCerveja("tok", ID, bytes, ambiente)).toEqual({ tipo: "limite" });
    });

    it.each([404, 500, 503, "rede" as const])(
      "storage %s (bucket ausente ou fora do ar) vira aviso de envio indisponível",
      async (falha) => {
        aposStorage(falha);
        expect(await enviarFotoDaCerveja("tok", ID, bytes, ambiente)).toEqual({
          tipo: "recusado",
          mensagem: "Envio de fotos indisponível no momento. Tente de novo mais tarde.",
        });
      },
    );
  });
});
