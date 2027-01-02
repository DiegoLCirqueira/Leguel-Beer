"use server";

import {
  erroDoPedidoSchema,
  previaDoCupomRequestSchema,
  previaDoCupomSchema,
  type PreviaDoCupom,
} from "@leguele/shared";
import { urlDaApi } from "@/lib/auth/config";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";

export type ResultadoDaPrevia =
  | { tipo: "ok"; previa: PreviaDoCupom }
  | { tipo: "recusado"; mensagem: string }
  | { tipo: "sem-sessao" }
  | { tipo: "limite" }
  | { tipo: "erro" };

/** "Aplicar": a API calcula o desconto sobre a Geladeira da conta, sem gastar uso. Nunca lança. */
export async function aplicarCupomAction(codigo: unknown): Promise<ResultadoDaPrevia> {
  const token = await lerTokenDeAcesso();
  if (!token) return { tipo: "sem-sessao" };
  const corpo = previaDoCupomRequestSchema.safeParse({ codigo });
  if (!corpo.success) return { tipo: "erro" };
  try {
    const resposta = await fetch(`${urlDaApi()}/me/cupom`, {
      method: "POST",
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(corpo.data),
    });
    if (resposta.status === 401) return { tipo: "sem-sessao" };
    if (resposta.status === 429) return { tipo: "limite" };
    const lido: unknown = await resposta.json().catch(() => undefined);
    if (resposta.status === 409) {
      const erro = erroDoPedidoSchema.safeParse(lido);
      return erro.success && erro.data.code === "COUPON_REJECTED"
        ? { tipo: "recusado", mensagem: erro.data.message }
        : { tipo: "erro" };
    }
    const previa = previaDoCupomSchema.safeParse(lido);
    return resposta.ok && previa.success ? { tipo: "ok", previa: previa.data } : { tipo: "erro" };
  } catch {
    return { tipo: "erro" };
  }
}
