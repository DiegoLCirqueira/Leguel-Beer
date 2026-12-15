import {
  filaDePedidosDoAdminSchema,
  pedidoDoAdminSchema,
  type PedidoDaFilaDoAdmin,
  type PedidoDoAdmin,
  type StatusDoPedido,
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

export type ResultadoDaFila =
  | { tipo: "ok"; pedidos: PedidoDaFilaDoAdmin[]; proximoCursor: string | null }
  | { tipo: "sem-sessao" }
  | { tipo: "erro" };

/** GET /admin/pedidos: uma página (20) da fila, com `status` e `cursor` opcionais. Nunca lança. */
export async function listarFilaDoAdmin(
  token: string,
  { status, cursor }: { status?: StatusDoPedido; cursor?: string },
): Promise<ResultadoDaFila> {
  const partes: string[] = [];
  if (status) partes.push(`status=${status}`);
  if (cursor) partes.push(`cursor=${encodeURIComponent(cursor)}`);
  try {
    const resposta = await pedir(
      `/admin/pedidos${partes.length ? `?${partes.join("&")}` : ""}`,
      token,
    );
    if (resposta.status === 401) return { tipo: "sem-sessao" };
    if (!resposta.ok) return { tipo: "erro" };
    const lido = filaDePedidosDoAdminSchema.safeParse(await resposta.json());
    return lido.success
      ? { tipo: "ok", pedidos: lido.data.pedidos, proximoCursor: lido.data.proximoCursor }
      : { tipo: "erro" };
  } catch {
    return { tipo: "erro" };
  }
}

export type ResultadoDoPedidoDoAdmin =
  | { tipo: "ok"; pedido: PedidoDoAdmin }
  | { tipo: "sem-sessao" }
  | { tipo: "nao-encontrado" }
  | { tipo: "erro" };

/** GET /admin/pedidos/:id: o pedido com o cliente mínimo e o motivo do cancelamento. Nunca lança. */
export async function buscarPedidoDoAdmin(
  token: string,
  id: string,
): Promise<ResultadoDoPedidoDoAdmin> {
  if (!UUID.test(id)) return { tipo: "nao-encontrado" };
  try {
    const resposta = await pedir(`/admin/pedidos/${id}`, token);
    if (resposta.status === 401) return { tipo: "sem-sessao" };
    if (resposta.status === 404) return { tipo: "nao-encontrado" };
    if (!resposta.ok) return { tipo: "erro" };
    const lido = pedidoDoAdminSchema.safeParse(await resposta.json());
    return lido.success ? { tipo: "ok", pedido: lido.data } : { tipo: "erro" };
  } catch {
    return { tipo: "erro" };
  }
}

export type ResultadoDaAcao =
  /** `pedido` vem quando a API devolve o pedido no formato do admin (a confirmação de pagamento devolve outro). */
  | { tipo: "ok"; pedido?: PedidoDoAdmin }
  /** `ORDER_STATUS_CONFLICT`: outro toque ou a expiração venceu; a tela recarrega. */
  | { tipo: "conflito"; mensagem: string }
  /** 429: mais de 30 escritas por minuto. */
  | { tipo: "limite" }
  | { tipo: "sem-sessao" }
  | { tipo: "nao-encontrado" }
  | { tipo: "erro" };

export const ACOES_DO_PEDIDO = [
  "confirmar-pagamento",
  "iniciar-preparo",
  "saiu-para-entrega",
  "marcar-como-entregue",
] as const;
export type AcaoDoPedido = (typeof ACOES_DO_PEDIDO)[number];

async function escrever(caminho: string, token: string, corpo?: unknown): Promise<ResultadoDaAcao> {
  try {
    const resposta = await pedir(caminho, token, {
      method: "POST",
      ...(corpo !== undefined
        ? { body: JSON.stringify(corpo), headers: { "Content-Type": "application/json" } }
        : {}),
    });
    if (resposta.status === 401) return { tipo: "sem-sessao" };
    if (resposta.status === 404) return { tipo: "nao-encontrado" };
    if (resposta.status === 429) return { tipo: "limite" };
    if (resposta.status === 409) {
      const erro: unknown = await resposta.json().catch(() => undefined);
      const mensagem =
        typeof erro === "object" && erro !== null && "message" in erro
          ? String((erro as { message: unknown }).message)
          : "";
      return { tipo: "conflito", mensagem };
    }
    if (!resposta.ok) return { tipo: "erro" };
    const lido = pedidoDoAdminSchema.safeParse(await resposta.json().catch(() => undefined));
    // Confirmar pagamento devolve outro formato: o que vale é a ação ter dado certo.
    return lido.success
      ? { tipo: "ok", pedido: lido.data }
      : { tipo: "ok", pedido: undefined as never };
  } catch {
    return { tipo: "erro" };
  }
}

/** Iniciar preparo, Saiu para entrega, Marcar como entregue e Confirmar pagamento: sem corpo. */
export function avancarPedidoDoAdmin(
  token: string,
  id: string,
  acao: AcaoDoPedido,
): Promise<ResultadoDaAcao> {
  if (!UUID.test(id)) return Promise.resolve({ tipo: "nao-encontrado" });
  return escrever(`/admin/pedidos/${id}/${acao}`, token);
}

/** POST /admin/pedidos/:id/cancelar com o motivo (interno; o cliente vê só "Cancelado"). */
export function cancelarPedidoDoAdmin(
  token: string,
  id: string,
  motivo: string,
): Promise<ResultadoDaAcao> {
  if (!UUID.test(id)) return Promise.resolve({ tipo: "nao-encontrado" });
  return escrever(`/admin/pedidos/${id}/cancelar`, token, { motivo });
}
