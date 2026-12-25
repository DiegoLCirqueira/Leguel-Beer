import {
  historicoDoEstoqueSchema,
  listaDoEstoqueSchema,
  type AjusteDeEstoque,
  type ItemDoEstoque,
  type MovimentoDeEstoque,
} from "@leguele/shared";
import { urlDaApi } from "@/lib/auth/config";

/** Uma API que não responde não pode deixar a tela esperando. */
const TEMPO_LIMITE_MS = 8000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const pedir = (caminho: string, token: string, extras: RequestInit = {}) =>
  fetch(`${urlDaApi()}${caminho}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    ...extras,
    headers: { Authorization: `Bearer ${token}`, ...(extras.headers as object) },
  });

export type ResultadoDoEstoque =
  { tipo: "ok"; itens: ItemDoEstoque[] } | { tipo: "sem-sessao" } | { tipo: "erro" };

/** GET /admin/estoque: as cervejas ativas com físico, reservado, disponível e mínimo. Nunca lança. */
export async function buscarEstoque(token: string): Promise<ResultadoDoEstoque> {
  try {
    const resposta = await pedir("/admin/estoque", token);
    if (resposta.status === 401) return { tipo: "sem-sessao" };
    if (!resposta.ok) return { tipo: "erro" };
    const lido = listaDoEstoqueSchema.safeParse(await resposta.json());
    return lido.success ? { tipo: "ok", itens: lido.data.itens } : { tipo: "erro" };
  } catch {
    return { tipo: "erro" };
  }
}

export type ResultadoDoHistorico =
  | { tipo: "ok"; movimentos: MovimentoDeEstoque[]; proximoCursor: string | null }
  | { tipo: "sem-sessao" }
  | { tipo: "nao-encontrado" }
  | { tipo: "erro" };

/** GET /admin/estoque/:id/movimentos: o histórico, do mais recente ao mais antigo. Nunca lança. */
export async function buscarHistoricoDoEstoque(
  token: string,
  cervejaId: string,
  cursor?: string,
): Promise<ResultadoDoHistorico> {
  if (!UUID.test(cervejaId)) return { tipo: "nao-encontrado" };
  const consulta = cursor ? `?cursor=${encodeURIComponent(cursor)}` : "";
  try {
    const resposta = await pedir(`/admin/estoque/${cervejaId}/movimentos${consulta}`, token);
    if (resposta.status === 401) return { tipo: "sem-sessao" };
    if (resposta.status === 404) return { tipo: "nao-encontrado" };
    if (!resposta.ok) return { tipo: "erro" };
    const lido = historicoDoEstoqueSchema.safeParse(await resposta.json());
    return lido.success
      ? { tipo: "ok", movimentos: lido.data.movimentos, proximoCursor: lido.data.proximoCursor }
      : { tipo: "erro" };
  } catch {
    return { tipo: "erro" };
  }
}

export type ResultadoDoAjuste =
  | { tipo: "ok" }
  | { tipo: "recusado"; mensagem: string }
  | { tipo: "sem-sessao" }
  | { tipo: "nao-encontrado" }
  /** 429: a API limita as escritas do admin por minuto. */
  | { tipo: "limite" }
  | { tipo: "erro" };

/** POST /admin/estoque/:id/ajustes. A API não tem Idempotency-Key: a tela trava o botão no envio. */
export async function ajustarEstoque(
  token: string,
  cervejaId: string,
  ajuste: AjusteDeEstoque,
): Promise<ResultadoDoAjuste> {
  if (!UUID.test(cervejaId)) return { tipo: "nao-encontrado" };
  try {
    const resposta = await pedir(`/admin/estoque/${cervejaId}/ajustes`, token, {
      method: "POST",
      body: JSON.stringify(ajuste),
      headers: { "Content-Type": "application/json" },
    });
    if (resposta.ok) return { tipo: "ok" };
    if (resposta.status === 401) return { tipo: "sem-sessao" };
    if (resposta.status === 404) return { tipo: "nao-encontrado" };
    if (resposta.status === 429) return { tipo: "limite" };
    if (resposta.status === 422) {
      const corpo: unknown = await resposta.json().catch(() => undefined);
      const mensagem =
        typeof corpo === "object" && corpo !== null && "message" in corpo
          ? String((corpo as { message: unknown }).message)
          : "";
      return mensagem ? { tipo: "recusado", mensagem } : { tipo: "erro" };
    }
    return { tipo: "erro" };
  } catch {
    return { tipo: "erro" };
  }
}
