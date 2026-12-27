import {
  categoriaDoAdminSchema,
  listaDeCategoriasDoAdminSchema,
  type CategoriaDoAdmin,
  type CriarCategoria,
  type EditarCategoria,
} from "@leguele/shared";
import { urlDaApi } from "@/lib/auth/config";

const TEMPO_LIMITE_MS = 10000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const pedir = (caminho: string, token: string, extras: RequestInit = {}) =>
  fetch(`${urlDaApi()}${caminho}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    ...extras,
    headers: { Authorization: `Bearer ${token}`, ...(extras.headers as object) },
  });

type Falha =
  | { tipo: "sem-sessao" }
  | { tipo: "nao-encontrada" }
  /** 409 (nome repetido, categoria com cervejas): a API manda o texto pronto. */
  | { tipo: "recusado"; mensagem: string }
  /** 429: a API limita as escritas do admin por minuto. */
  | { tipo: "limite" }
  | { tipo: "erro" };

async function falhaDaResposta(resposta: Response): Promise<Falha> {
  if (resposta.status === 401) return { tipo: "sem-sessao" };
  if (resposta.status === 404) return { tipo: "nao-encontrada" };
  if (resposta.status === 429) return { tipo: "limite" };
  if (resposta.status === 409) {
    const corpo: unknown = await resposta.json().catch(() => undefined);
    const mensagem =
      typeof corpo === "object" && corpo !== null && "message" in corpo
        ? String((corpo as { message: unknown }).message)
        : "";
    return mensagem ? { tipo: "recusado", mensagem } : { tipo: "erro" };
  }
  return { tipo: "erro" };
}

export type ResultadoDaLista =
  { tipo: "ok"; categorias: CategoriaDoAdmin[] } | { tipo: "sem-sessao" } | { tipo: "erro" };

/** GET /admin/categorias (por ordem, com os totais de cervejas). Nunca lança. */
export async function buscarCategorias(token: string): Promise<ResultadoDaLista> {
  try {
    const resposta = await pedir("/admin/categorias", token);
    if (resposta.status === 401) return { tipo: "sem-sessao" };
    if (!resposta.ok) return { tipo: "erro" };
    const lido = listaDeCategoriasDoAdminSchema.safeParse(await resposta.json());
    return lido.success ? { tipo: "ok", categorias: lido.data.categorias } : { tipo: "erro" };
  } catch {
    return { tipo: "erro" };
  }
}

export type ResultadoDaGravacao = { tipo: "ok"; categoria: CategoriaDoAdmin } | Falha;

async function gravar(
  caminho: string,
  token: string,
  metodo: "POST" | "PATCH",
  corpo: unknown,
): Promise<ResultadoDaGravacao> {
  try {
    const resposta = await pedir(caminho, token, {
      method: metodo,
      body: JSON.stringify(corpo),
      headers: { "Content-Type": "application/json" },
    });
    if (!resposta.ok) return await falhaDaResposta(resposta);
    const lido = categoriaDoAdminSchema.safeParse(await resposta.json());
    return lido.success ? { tipo: "ok", categoria: lido.data } : { tipo: "erro" };
  } catch {
    return { tipo: "erro" };
  }
}

/** POST /admin/categorias: o slug nasce do nome; sem ordem, entra depois da última. */
export const criarCategoria = (token: string, dados: CriarCategoria) =>
  gravar("/admin/categorias", token, "POST", dados);

/** PATCH /admin/categorias/:id: só nome e ordem (o slug nunca muda). */
export function editarCategoria(
  token: string,
  id: string,
  dados: EditarCategoria,
): Promise<ResultadoDaGravacao> {
  if (!UUID.test(id)) return Promise.resolve({ tipo: "nao-encontrada" });
  return gravar(`/admin/categorias/${id}`, token, "PATCH", dados);
}

export type ResultadoDoApagar = { tipo: "ok" } | Falha;

/** DELETE /admin/categorias/:id: a API recusa (409) se a categoria ainda tem cervejas, ativas ou não. */
export async function apagarCategoria(token: string, id: string): Promise<ResultadoDoApagar> {
  if (!UUID.test(id)) return { tipo: "nao-encontrada" };
  try {
    const resposta = await pedir(`/admin/categorias/${id}`, token, { method: "DELETE" });
    return resposta.ok ? { tipo: "ok" } : await falhaDaResposta(resposta);
  } catch {
    return { tipo: "erro" };
  }
}
