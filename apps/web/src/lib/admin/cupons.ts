import { adminCouponSchema, type AdminCoupon, type CreateCoupon } from "@leguele/shared";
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

export type Falha =
  | { tipo: "sem-sessao" }
  | { tipo: "nao-encontrado" }
  /** 400 no campo `codigo`: a API manda o texto pronto. */
  | { tipo: "codigo-em-uso"; mensagem: string }
  /** 429: a API limita as escritas do admin por minuto. */
  | { tipo: "limite" }
  | { tipo: "erro" };
export type ResultadoDaLista =
  { tipo: "ok"; cupons: AdminCoupon[] } | { tipo: "sem-sessao" } | { tipo: "erro" };
export type ResultadoDaGravacao = { tipo: "ok"; cupom: AdminCoupon } | Falha;

/** GET /admin/cupons (os mais novos primeiro). Nunca lança. */
export async function buscarCupons(token: string): Promise<ResultadoDaLista> {
  try {
    const resposta = await pedir("/admin/cupons", token);
    if (resposta.status === 401) return { tipo: "sem-sessao" };
    if (!resposta.ok) return { tipo: "erro" };
    const lido = adminCouponSchema.array().safeParse(await resposta.json());
    return lido.success ? { tipo: "ok", cupons: lido.data } : { tipo: "erro" };
  } catch {
    return { tipo: "erro" };
  }
}

async function falhaDaResposta(resposta: Response): Promise<Falha> {
  if (resposta.status === 401) return { tipo: "sem-sessao" };
  if (resposta.status === 404) return { tipo: "nao-encontrado" };
  if (resposta.status === 429) return { tipo: "limite" };
  if (resposta.status === 400) {
    const corpo = (await resposta.json().catch(() => undefined)) as
      { details?: { field?: unknown; message?: unknown }[] } | undefined;
    const doCodigo = corpo?.details?.find((item) => item.field === "codigo");
    if (doCodigo) return { tipo: "codigo-em-uso", mensagem: String(doCodigo.message) };
  }
  return { tipo: "erro" };
}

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
    const lido = adminCouponSchema.safeParse(await resposta.json());
    return lido.success ? { tipo: "ok", cupom: lido.data } : { tipo: "erro" };
  } catch {
    return { tipo: "erro" };
  }
}

/** POST /admin/cupons: o cupom nasce ativo e com uso zero (`ativo` não vai no corpo). */
export const criarCupom = (token: string, dados: CreateCoupon) =>
  gravar("/admin/cupons", token, "POST", dados);

/** PATCH /admin/cupons/:id/ativacao. */
export function definirAtivacao(
  token: string,
  id: string,
  ativo: boolean,
): Promise<ResultadoDaGravacao> {
  if (!UUID.test(id)) return Promise.resolve({ tipo: "nao-encontrado" });
  return gravar(`/admin/cupons/${id}/ativacao`, token, "PATCH", { ativo });
}
