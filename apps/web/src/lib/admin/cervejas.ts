import {
  cervejaDoAdminSchema,
  ehWebp,
  FOTO_TAMANHO_MAXIMO_BYTES,
  caminhoDeEnvioRespostaSchema,
  listaDeCervejasDoAdminSchema,
  type CervejaDoAdmin,
  type CriarCerveja,
  type EditarCerveja,
} from "@leguele/shared";
import { urlDaApi } from "@/lib/auth/config";

const TEMPO_LIMITE_MS = 8000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const pedir = (caminho: string, token: string, extras: RequestInit = {}) =>
  fetch(`${urlDaApi()}${caminho}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    ...extras,
    headers: { Authorization: `Bearer ${token}`, ...(extras.headers as object) },
  });

export type ResultadoDaLista =
  { tipo: "ok"; cervejas: CervejaDoAdmin[] } | { tipo: "sem-sessao" } | { tipo: "erro" };

/** GET /admin/cervejas, com busca por nome e filtro Todas / Ativas / Inativas. Nunca lança. */
export async function listarCervejasDoAdmin(
  token: string,
  { busca, estado }: { busca?: string; estado?: "todas" | "ativas" | "inativas" },
): Promise<ResultadoDaLista> {
  const partes: string[] = [];
  if (busca) partes.push(`busca=${encodeURIComponent(busca)}`);
  if (estado) partes.push(`estado=${estado}`);
  try {
    const resposta = await pedir(
      `/admin/cervejas${partes.length ? `?${partes.join("&")}` : ""}`,
      token,
    );
    if (resposta.status === 401) return { tipo: "sem-sessao" };
    if (!resposta.ok) return { tipo: "erro" };
    const lido = listaDeCervejasDoAdminSchema.safeParse(await resposta.json());
    return lido.success ? { tipo: "ok", cervejas: lido.data.cervejas } : { tipo: "erro" };
  } catch {
    return { tipo: "erro" };
  }
}

export type ResultadoDaCerveja =
  | { tipo: "ok"; cerveja: CervejaDoAdmin }
  | { tipo: "sem-sessao" }
  | { tipo: "nao-encontrado" }
  | { tipo: "erro" };

/** GET /admin/cervejas/:id. Nunca lança. */
export async function buscarCervejaDoAdmin(token: string, id: string): Promise<ResultadoDaCerveja> {
  if (!UUID.test(id)) return { tipo: "nao-encontrado" };
  try {
    const resposta = await pedir(`/admin/cervejas/${id}`, token);
    return await lerCerveja(resposta);
  } catch {
    return { tipo: "erro" };
  }
}

async function lerCerveja(resposta: Response): Promise<ResultadoDaCerveja> {
  if (resposta.status === 401) return { tipo: "sem-sessao" };
  if (resposta.status === 404) return { tipo: "nao-encontrado" };
  if (!resposta.ok) return { tipo: "erro" };
  const lido = cervejaDoAdminSchema.safeParse(await resposta.json());
  return lido.success ? { tipo: "ok", cerveja: lido.data } : { tipo: "erro" };
}

export type ResultadoDaGravacao =
  | { tipo: "ok"; cerveja: CervejaDoAdmin }
  | { tipo: "recusado"; mensagem: string }
  | { tipo: "sem-sessao" }
  | { tipo: "nao-encontrado" }
  /** 429: a API limita as escritas do admin por minuto. */
  | { tipo: "limite" }
  | { tipo: "erro" };

async function gravar(
  caminho: string,
  token: string,
  metodo: "POST" | "PUT",
  corpo: unknown,
): Promise<ResultadoDaGravacao> {
  try {
    const resposta = await pedir(caminho, token, {
      method: metodo,
      body: JSON.stringify(corpo),
      headers: { "Content-Type": "application/json" },
    });
    if (resposta.status === 429) return { tipo: "limite" };
    if (resposta.status === 409 || resposta.status === 422) {
      const erro: unknown = await resposta.json().catch(() => undefined);
      const mensagem =
        typeof erro === "object" && erro !== null && "message" in erro
          ? String((erro as { message: unknown }).message)
          : "";
      return mensagem ? { tipo: "recusado", mensagem } : { tipo: "erro" };
    }
    return await lerCerveja(resposta);
  } catch {
    return { tipo: "erro" };
  }
}

/** POST /admin/cervejas: a API recusa categoria cheia (409) e nome repetido (409). */
export const criarCerveja = (token: string, dados: CriarCerveja) =>
  gravar("/admin/cervejas", token, "POST", dados);

/** PUT /admin/cervejas/:id: não muda slug nem estoque físico. */
export function editarCerveja(
  token: string,
  id: string,
  dados: EditarCerveja,
): Promise<ResultadoDaGravacao> {
  if (!UUID.test(id)) return Promise.resolve({ tipo: "nao-encontrado" });
  return gravar(`/admin/cervejas/${id}`, token, "PUT", dados);
}

export type ResultadoDaFoto =
  | { tipo: "ok" }
  | { tipo: "recusado"; mensagem: string }
  | { tipo: "sem-sessao" }
  | { tipo: "nao-encontrado" }
  /** 429: limite de escritas da API ou de envios do armazenamento. */
  | { tipo: "limite" }
  | { tipo: "erro" };

/**
 * Envia a foto (ADR-017): a API emite o caminho, o servidor do site grava o WebP no bucket privado
 * com a sessão do admin e a API publica. Confere WebP e 40 KB antes de gastar o caminho.
 */
export async function enviarFotoDaCerveja(
  token: string,
  id: string,
  bytes: Uint8Array,
  ambiente: { SUPABASE_URL?: string | undefined; SUPABASE_ANON_KEY?: string | undefined },
): Promise<ResultadoDaFoto> {
  if (!UUID.test(id)) return { tipo: "nao-encontrado" };
  const supabase = ambiente.SUPABASE_URL?.replace(/\/+$/, "");
  const anon = ambiente.SUPABASE_ANON_KEY;
  if (!supabase || !anon) return { tipo: "erro" };
  if (bytes.length > FOTO_TAMANHO_MAXIMO_BYTES || !ehWebp(bytes)) {
    return { tipo: "recusado", mensagem: "A foto precisa ser um WebP de até 40 KB." };
  }
  try {
    const emissao = await pedir("/admin/cervejas/foto/caminho", token, { method: "POST" });
    if (emissao.status === 401) return { tipo: "sem-sessao" };
    if (emissao.status === 429) return { tipo: "limite" };
    if (!emissao.ok) return { tipo: "erro" };
    const lido = caminhoDeEnvioRespostaSchema.safeParse(await emissao.json());
    if (!lido.success) return { tipo: "erro" };
    const { caminho } = lido.data;

    const indisponivel: ResultadoDaFoto = {
      tipo: "recusado",
      mensagem: "Envio de fotos indisponível no momento. Tente de novo mais tarde.",
    };
    // Em produção o bucket pode ainda não existir (migration das fotos): isso não pode quebrar a tela.
    let envio: Response;
    try {
      envio = await fetch(`${supabase}/storage/v1/object/cervejas-envio/${caminho}`, {
        method: "POST",
        cache: "no-store",
        signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
        headers: {
          Authorization: `Bearer ${token}`,
          apikey: anon,
          "Content-Type": "image/webp",
          "x-upsert": "false",
        },
        body: bytes as unknown as BodyInit,
      });
    } catch {
      return indisponivel;
    }
    if (envio.status === 401 || envio.status === 403) return { tipo: "sem-sessao" };
    if (envio.status === 429) return { tipo: "limite" };
    if (!envio.ok) return indisponivel;

    const publicacao = await pedir(`/admin/cervejas/${id}/foto`, token, {
      method: "POST",
      body: JSON.stringify({ caminho }),
      headers: { "Content-Type": "application/json" },
    });
    if (publicacao.status === 404) return { tipo: "nao-encontrado" };
    if (publicacao.status === 429) return { tipo: "limite" };
    if (publicacao.status === 422 || publicacao.status === 400) {
      return { tipo: "recusado", mensagem: "A foto precisa ser um WebP de até 40 KB." };
    }
    return publicacao.ok ? { tipo: "ok" } : { tipo: "erro" };
  } catch {
    return { tipo: "erro" };
  }
}
