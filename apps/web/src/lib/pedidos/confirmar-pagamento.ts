import { urlDaApi } from "@/lib/auth/config";

export type ResultadoDaConfirmacao =
  | { tipo: "ok" }
  | { tipo: "sem-sessao" }
  | { tipo: "nao-encontrado" }
  /** O pedido não aguarda mais pagamento (venceu, foi cancelado ou já andou). */
  | { tipo: "recusado" }
  | { tipo: "erro" };

const TEMPO_LIMITE_MS = 15000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** POST /me/pedidos/:id/confirmar-pagamento (pagamento simulado, ADR-020): nada é cobrado. Nunca lança. */
export async function confirmarPagamento(
  token: string,
  id: string,
): Promise<ResultadoDaConfirmacao> {
  if (!UUID.test(id)) return { tipo: "nao-encontrado" };
  try {
    const resposta = await fetch(`${urlDaApi()}/me/pedidos/${id}/confirmar-pagamento`, {
      method: "POST",
      cache: "no-store",
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
      headers: { Authorization: `Bearer ${token}` },
    });
    if (resposta.ok) return { tipo: "ok" };
    if (resposta.status === 401) return { tipo: "sem-sessao" };
    if (resposta.status === 404) return { tipo: "nao-encontrado" };
    if (resposta.status === 409) return { tipo: "recusado" };
    return { tipo: "erro" };
  } catch {
    return { tipo: "erro" };
  }
}
