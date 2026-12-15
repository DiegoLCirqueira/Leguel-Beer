"use server";

import { configuracoesDeEntregaSchema, simularFreteSchema } from "@leguele/shared";
import {
  salvarEntrega,
  simularEntrega,
  type ResultadoDaSimulacao,
  type ResultadoDoSalvar,
} from "@/lib/admin/entrega";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";

/** Salva as configurações de entrega: o servidor valida de novo e a API confere o papel e os mapas. */
export async function salvarEntregaAction(entrada: unknown): Promise<ResultadoDoSalvar> {
  const token = await lerTokenDeAcesso();
  if (!token) return { tipo: "sem-sessao" };
  const configuracoes = configuracoesDeEntregaSchema.safeParse(entrada);
  if (!configuracoes.success) return { tipo: "invalido" };
  return salvarEntrega(token, configuracoes.data);
}

/** Simula o frete com as configurações salvas; não grava nada. */
export async function simularEntregaAction(entrada: unknown): Promise<ResultadoDaSimulacao> {
  const token = await lerTokenDeAcesso();
  if (!token) return { tipo: "sem-sessao" };
  const pedido = simularFreteSchema.safeParse(entrada);
  if (!pedido.success) return { tipo: "invalido" };
  return simularEntrega(token, pedido.data);
}
