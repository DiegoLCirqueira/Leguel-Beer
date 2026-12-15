import { listaDePedidosSchema, type PedidoDaLista, type StatusDoPedido } from "@leguele/shared";
import { urlDaApi } from "@/lib/auth/config";

export type ResultadoDaListagem =
  | { tipo: "ok"; pedidos: PedidoDaLista[]; proximoCursor: string | null }
  | { tipo: "sem-sessao" }
  | { tipo: "erro" };

/** Uma API que não responde não pode deixar a tela esperando. */
const TEMPO_LIMITE_MS = 8000;

/** GET /me/pedidos no servidor do site: uma página (20), com `status` e `cursor` opcionais. Nunca lança. */
export async function listarPedidos(
  token: string,
  { status, cursor }: { status?: StatusDoPedido; cursor?: string },
): Promise<ResultadoDaListagem> {
  const consulta = new URLSearchParams();
  if (status) consulta.set("status", status);
  if (cursor) consulta.set("cursor", cursor);
  const texto = consulta.toString().replaceAll("+", "%20");
  try {
    const resposta = await fetch(`${urlDaApi()}/me/pedidos${texto ? `?${texto}` : ""}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
      headers: { Authorization: `Bearer ${token}` },
    });
    if (resposta.status === 401) return { tipo: "sem-sessao" };
    if (!resposta.ok) return { tipo: "erro" };
    const lida = listaDePedidosSchema.safeParse(await resposta.json());
    return lida.success
      ? { tipo: "ok", pedidos: lida.data.pedidos, proximoCursor: lida.data.proximoCursor }
      : { tipo: "erro" };
  } catch {
    return { tipo: "erro" };
  }
}
