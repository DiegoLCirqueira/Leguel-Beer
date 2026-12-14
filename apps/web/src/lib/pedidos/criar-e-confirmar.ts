import {
  erroDaConfirmacaoSchema,
  erroDoPedidoSchema,
  pedidoCriadoSchema,
  type AjusteDaGeladeira,
  type CriarPedidoRequest,
  type ErroDoPedido,
} from "@leguele/shared";
import { urlDaApi } from "@/lib/auth/config";

export type ResultadoDeCriarEConfirmar =
  | { tipo: "ok"; pedidoId: string }
  /** O pedido existe, mas o pagamento simulado não confirmou: o cliente o acha em "Meus pedidos". */
  | { tipo: "nao-confirmado"; pedidoId: string; expirado: boolean }
  /** Já havia outro pedido aguardando pagamento (409 `PENDING_ORDER`). */
  | { tipo: "pedido-pendente"; pedidoId: string }
  | {
      tipo: "recusado";
      codigo: Exclude<ErroDoPedido["code"], "PENDING_ORDER">;
      mensagem: string;
      totalAtualCentavos?: number;
      ajustes?: AjusteDaGeladeira[];
    }
  | { tipo: "sem-sessao" }
  | { tipo: "erro" };

export type DadosDoPedido = Omit<CriarPedidoRequest, "enderecoId"> & {
  token: string;
  /** Uma por tentativa de finalizar: o mesmo toque repetido não cria dois pedidos. */
  chave: string;
  enderecoId?: string;
};

/** Mapas fora do ar ou entrega sem configuração (503): a API não sabe o frete, e o cliente não pode agir. */
const SEM_FRETE = new Set(["MAPS_UNAVAILABLE", "DELIVERY_SETTINGS_MISSING"]);
const MENSAGEM_SEM_FRETE = "Não conseguimos calcular o frete agora.";

/** Uma API que não responde não pode deixar a tela esperando. */
const TEMPO_LIMITE_MS = 15000;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const post = (
  url: string,
  token: string,
  extras: RequestInit & { headers?: Record<string, string> },
) =>
  fetch(url, {
    method: "POST",
    cache: "no-store",
    signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    ...extras,
    headers: { Authorization: `Bearer ${token}`, ...extras.headers },
  });

/**
 * POST /me/pedidos (com `Idempotency-Key`) e, criado, POST /me/pedidos/:id/confirmar-pagamento: o
 * pagamento é só visual (ADR-020), então o pedido nasce e já é confirmado. Itens, preços e frete vêm
 * da Geladeira da conta, na API. Nunca lança e nunca leva dado de cartão.
 */
export async function criarEConfirmarPedido({
  token,
  chave,
  enderecoId,
  ...corpo
}: DadosDoPedido): Promise<ResultadoDeCriarEConfirmar> {
  try {
    const criar = await post(`${urlDaApi()}/me/pedidos`, token, {
      headers: { "Content-Type": "application/json", "Idempotency-Key": chave },
      body: JSON.stringify(
        corpo.modo === "entrega" && enderecoId ? { ...corpo, enderecoId } : corpo,
      ),
    });
    if (criar.status === 401) return { tipo: "sem-sessao" };
    const resposta: unknown = await criar.json().catch(() => undefined);
    if (!criar.ok) {
      const erro = erroDoPedidoSchema.safeParse(resposta);
      if (!erro.success) return { tipo: "erro" };
      if (erro.data.code === "PENDING_ORDER" && "pedidoId" in erro.data) {
        return { tipo: "pedido-pendente", pedidoId: erro.data.pedidoId };
      }
      return {
        tipo: "recusado",
        codigo: erro.data.code as Exclude<ErroDoPedido["code"], "PENDING_ORDER">,
        mensagem: SEM_FRETE.has(erro.data.code) ? MENSAGEM_SEM_FRETE : erro.data.message,
        ...("totalAtualCentavos" in erro.data
          ? { totalAtualCentavos: erro.data.totalAtualCentavos }
          : {}),
        ...("ajustes" in erro.data ? { ajustes: erro.data.ajustes } : {}),
      };
    }
    const criado = pedidoCriadoSchema.safeParse(resposta);
    if (!criado.success || !UUID.test(criado.data.id)) return { tipo: "erro" };
    const pedidoId = criado.data.id;

    const confirmar = await post(
      `${urlDaApi()}/me/pedidos/${pedidoId}/confirmar-pagamento`,
      token,
      {},
    );
    if (confirmar.ok) return { tipo: "ok", pedidoId };
    const falha = erroDaConfirmacaoSchema.safeParse(await confirmar.json().catch(() => undefined));
    // O pedido venceu antes de o pagamento confirmar: a API o cancelou.
    return {
      tipo: "nao-confirmado",
      pedidoId,
      expirado: falha.success && falha.data.code === "ORDER_EXPIRED",
    };
  } catch {
    return { tipo: "erro" };
  }
}
