import { listaDePedidosSchema, type PedidoDaLista } from "@leguele/shared";
import { urlDaApi } from "@/lib/auth/config";

export type ResultadoDosRecentes =
  { tipo: "ok"; pedidos: PedidoDaLista[] } | { tipo: "sem-sessao" } | { tipo: "erro" };

/** Uma API que não responde não pode deixar a tela esperando. */
const TEMPO_LIMITE_MS = 8000;

/** GET /me/pedidos?limite=3 no servidor do site: os 3 pedidos mais recentes da conta. Nunca lança. */
export async function listarPedidosRecentes(token: string): Promise<ResultadoDosRecentes> {
  try {
    const resposta = await fetch(`${urlDaApi()}/me/pedidos?limite=3`, {
      cache: "no-store",
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
      headers: { Authorization: `Bearer ${token}` },
    });
    if (resposta.status === 401) return { tipo: "sem-sessao" };
    if (!resposta.ok) return { tipo: "erro" };
    const lida = listaDePedidosSchema.safeParse(await resposta.json());
    return lida.success ? { tipo: "ok", pedidos: lida.data.pedidos.slice(0, 3) } : { tipo: "erro" };
  } catch {
    return { tipo: "erro" };
  }
}
