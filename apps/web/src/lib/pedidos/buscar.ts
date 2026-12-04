import { pedidoDoClienteSchema, type PedidoDoCliente } from "@leguele/shared";
import { urlDaApi } from "@/lib/auth/config";

export type ResultadoDoPedido =
  | { tipo: "ok"; pedido: PedidoDoCliente }
  | { tipo: "sem-sessao" }
  | { tipo: "nao-encontrado" }
  | { tipo: "erro" };

/** Uma API que não responde não pode deixar a tela esperando. */
const TEMPO_LIMITE_MS = 8000;

/** O id só entra no caminho se for UUID (o formato dos pedidos): nada de `..` ou `/`. */
const ID_SEGURO = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** GET /me/pedidos/:id no servidor do site, com o token da sessão. A API confere a posse. Nunca lança. */
export async function buscarPedido(token: string, id: string): Promise<ResultadoDoPedido> {
  if (!ID_SEGURO.test(id)) return { tipo: "nao-encontrado" };
  try {
    const resposta = await fetch(`${urlDaApi()}/me/pedidos/${id}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
      headers: { Authorization: `Bearer ${token}` },
    });
    if (resposta.status === 401) return { tipo: "sem-sessao" };
    if (resposta.status === 404) return { tipo: "nao-encontrado" };
    if (!resposta.ok) return { tipo: "erro" };
    const lido = pedidoDoClienteSchema.safeParse(await resposta.json());
    return lido.success ? { tipo: "ok", pedido: lido.data } : { tipo: "erro" };
  } catch {
    return { tipo: "erro" };
  }
}
