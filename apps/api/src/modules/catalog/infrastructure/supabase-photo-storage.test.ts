import { describe, expect, it } from "vitest";
import { PhotoStorageUnavailableError } from "../domain/beer-photo.js";
import { STORAGE_TIMEOUT_MS, SupabasePhotoStorage } from "./supabase-photo-storage.js";

type Call = { url: string; init: RequestInit };

function storageWith(respond: (call: Call) => Response) {
  const calls: Call[] = [];
  const fetchStub = (async (url: string | URL | Request, init?: RequestInit) => {
    const call = { url: String(url), init: init ?? {} };
    calls.push(call);
    return respond(call);
  }) as typeof fetch;
  const storage = new SupabasePhotoStorage("http://supabase.test", "anon-key", fetchStub);
  return { storage, calls };
}

const header = (call: Call, name: string) => (call.init.headers as Record<string, string>)[name];

describe("SupabasePhotoStorage", () => {
  it("lê o envio no bucket privado com o token do admin e a chave pública, nunca uma chave de serviço", async () => {
    const { storage, calls } = storageWith(() => new Response(new Uint8Array([1, 2, 3])));

    const bytes = await storage.readUpload("a.webp", "token-do-admin", 40_960);

    expect(Array.from(bytes === "too-large" ? [] : (bytes ?? []))).toEqual([1, 2, 3]);
    expect(calls[0]?.url).toBe(
      "http://supabase.test/storage/v1/object/authenticated/cervejas-envio/a.webp",
    );
    expect(header(calls[0] as Call, "Authorization")).toBe("Bearer token-do-admin");
    expect(header(calls[0] as Call, "apikey")).toBe("anon-key");
  });

  it("recusa pelo Content-Length, antes de baixar o corpo, o arquivo acima do teto", async () => {
    let bodyRead = false;
    const huge = new Response(null, { headers: { "Content-Length": "40961" } });
    Object.defineProperty(huge, "arrayBuffer", {
      value: async () => {
        bodyRead = true;
        return new ArrayBuffer(0);
      },
    });
    const { storage } = storageWith(() => huge);

    expect(await storage.readUpload("a.webp", "t", 40_960)).toBe("too-large");
    expect(bodyRead).toBe(false);

    const exact = storageWith(
      () => new Response(new Uint8Array(3), { headers: { "Content-Length": "40960" } }),
    );
    expect((await exact.storage.readUpload("a.webp", "t", 40_960)) instanceof Uint8Array).toBe(
      true,
    );
  });

  it("arquivo que não existe (404 ou 400 do armazenamento) devolve null; outro erro lança", async () => {
    const missing = storageWith(() => new Response("{}", { status: 404 }));
    const broken = storageWith(() => new Response("{}", { status: 500 }));

    expect(await missing.storage.readUpload("a.webp", "t", 40_960)).toBeNull();
    await expect(broken.storage.readUpload("a.webp", "t", 40_960)).rejects.toThrow();
  });

  it("apaga o envio no bucket privado", async () => {
    const { storage, calls } = storageWith(() => new Response("{}", { status: 200 }));

    await storage.deleteUpload("a.webp", "t");

    expect(calls[0]?.init.method).toBe("DELETE");
    expect(calls[0]?.url).toBe("http://supabase.test/storage/v1/object/cervejas-envio/a.webp");
  });

  it("publica no bucket público sem sobrescrever e devolve o endereço público", async () => {
    const { storage, calls } = storageWith(() => new Response("{}", { status: 200 }));

    const url = await storage.publish("nova.webp", new Uint8Array([9]), "t");

    expect(url).toBe("http://supabase.test/storage/v1/object/public/cervejas/nova.webp");
    expect(calls[0]?.init.method).toBe("POST");
    expect(calls[0]?.url).toBe("http://supabase.test/storage/v1/object/cervejas/nova.webp");
    expect(header(calls[0] as Call, "Content-Type")).toBe("image/webp");
    expect(header(calls[0] as Call, "x-upsert")).toBe("false");
  });

  it("falha do armazenamento ao publicar lança, sem devolver endereço", async () => {
    const { storage } = storageWith(() => new Response("{}", { status: 409 }));

    await expect(storage.publish("nova.webp", new Uint8Array([9]), "t")).rejects.toThrow();
  });

  it("apagar um envio que já não existe (404) é sucesso: apagar duas vezes não quebra o fluxo", async () => {
    const { storage } = storageWith(() => new Response("", { status: 404 }));

    await expect(storage.deleteUpload("a.webp", "token")).resolves.toBeUndefined();
  });

  it.each([400, 401, 403, 500])(
    "apagar com %s do armazenamento lança, para o erro não passar em silêncio",
    async (status) => {
      const { storage } = storageWith(() => new Response("", { status }));

      await expect(storage.deleteUpload("a.webp", "token")).rejects.toThrow(
        `STORAGE_DELETE_${status}`,
      );
    },
  );

  it("arquivo com exatamente o teto passa; um byte acima é recusado", async () => {
    const com = (tamanho: number) =>
      storageWith(
        () => new Response(new Uint8Array([9]), { headers: { "content-length": String(tamanho) } }),
      ).storage;

    expect(await com(40_960).readUpload("a.webp", "t", 40_960)).toEqual(new Uint8Array([9]));
    expect(await com(40_961).readUpload("a.webp", "t", 40_960)).toBe("too-large");
  });

  it("sem Content-Length lê o corpo normalmente (a conferência do tamanho real é de quem recebe)", async () => {
    const { storage } = storageWith(() => new Response(new Uint8Array([1, 2])));

    expect(await storage.readUpload("a.webp", "t", 40_960)).toEqual(new Uint8Array([1, 2]));
  });
});

describe("SupabasePhotoStorage: prazo e queda do armazenamento", () => {
  /** Um fetch que só termina se for abortado: imita o Storage que não responde. */
  const semResposta = ((_url: unknown, init?: RequestInit) =>
    new Promise((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
    })) as typeof fetch;

  const comPrazoCurto = (fetchFn: typeof fetch) =>
    new SupabasePhotoStorage("http://supabase.test", "anon-key", fetchFn, 50);

  const chamadas = {
    leitura: (s: SupabasePhotoStorage) => s.readUpload("a.webp", "t", 40_960),
    exclusao: (s: SupabasePhotoStorage) => s.deleteUpload("a.webp", "t"),
    publicacao: (s: SupabasePhotoStorage) => s.publish("n.webp", new Uint8Array([1]), "t"),
  };

  it.each(Object.keys(chamadas) as (keyof typeof chamadas)[])(
    "%s: o Storage que não responde vira PhotoStorageUnavailableError no prazo, sem pendurar",
    async (nome) => {
      const inicio = Date.now();

      await expect(chamadas[nome](comPrazoCurto(semResposta))).rejects.toBeInstanceOf(
        PhotoStorageUnavailableError,
      );

      expect(Date.now() - inicio).toBeLessThan(2000);
    },
  );

  it("leitura com o corpo que nunca termina também vira PhotoStorageUnavailableError", async () => {
    const corpoTravado = ((_url: unknown, init?: RequestInit) =>
      Promise.resolve(
        new Response(
          new ReadableStream({
            start(controle) {
              init?.signal?.addEventListener("abort", () => controle.error(init.signal?.reason));
            },
          }),
        ),
      )) as typeof fetch;

    await expect(chamadas.leitura(comPrazoCurto(corpoTravado))).rejects.toBeInstanceOf(
      PhotoStorageUnavailableError,
    );
  });

  it.each(Object.keys(chamadas) as (keyof typeof chamadas)[])(
    "%s: falha de rede (fetch rejeita) vira PhotoStorageUnavailableError",
    async (nome) => {
      const semRede = (() => Promise.reject(new TypeError("fetch failed"))) as typeof fetch;

      await expect(chamadas[nome](comPrazoCurto(semRede))).rejects.toBeInstanceOf(
        PhotoStorageUnavailableError,
      );
    },
  );

  it.each(Object.keys(chamadas) as (keyof typeof chamadas)[])(
    "%s: a chamada leva um sinal de cancelamento",
    async (nome) => {
      const sinais: (AbortSignal | null | undefined)[] = [];
      const { storage } = storageWith((call) => {
        sinais.push(call.init.signal);
        return new Response(new Uint8Array([1]), { status: 200 });
      });

      await chamadas[nome](storage).catch(() => undefined);

      expect(sinais[0]).toBeInstanceOf(AbortSignal);
    },
  );

  it("o prazo de cada chamada é curto: as 3 do publish somam até 12 s", () => {
    expect(STORAGE_TIMEOUT_MS).toBeGreaterThan(0);
    expect(STORAGE_TIMEOUT_MS * 3).toBeLessThanOrEqual(12_000);
  });

  it("resposta de erro do Storage segue sendo um erro comum, não 'indisponível' (a causa é outra)", async () => {
    const { storage } = storageWith(() => new Response("{}", { status: 409 }));

    const erro = await chamadas.publicacao(storage).catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(Error);
    expect(erro).not.toBeInstanceOf(PhotoStorageUnavailableError);
  });
});
