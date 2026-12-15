import { z } from "zod";
import { numeroDoPedidoSchema } from "../pedido/numero.js";
import { statusDoPedidoSchema } from "../pedido/status.js";
import { pedidoDoClienteSchema } from "../pedido/detalhe.js";

/**
 * Uma linha da fila de pedidos do admin: só o que a lista precisa. Nunca nome, telefone nem endereço
 * completo (LGPD): o bairro basta e é nulo na retirada. Campo extra é descartado.
 */
export const pedidoDaFilaDoAdminSchema = z.object({
  id: z.string().min(1),
  numero: numeroDoPedidoSchema,
  status: statusDoPedidoSchema,
  criadoEm: z.iso.datetime(),
  totalCentavos: z.int().nonnegative(),
  bairro: z.string().min(1).nullable(),
});

export type PedidoDaFilaDoAdmin = z.infer<typeof pedidoDaFilaDoAdminSchema>;

/** Página da fila, do mais recente ao mais antigo; `proximoCursor` é nulo na última página. */
export const filaDePedidosDoAdminSchema = z.object({
  pedidos: z.array(pedidoDaFilaDoAdminSchema),
  proximoCursor: z.string().min(1).max(200).nullable(),
});

export type FilaDePedidosDoAdmin = z.infer<typeof filaDePedidosDoAdminSchema>;

/**
 * O pedido como o admin o lê: o do cliente (itens, valores, pagamento, endereço guardado e histórico)
 * mais o cliente mínimo para a entrega e o motivo do cancelamento, que é interno e só o admin vê.
 */
export const pedidoDoAdminSchema = pedidoDoClienteSchema.and(
  z.object({
    cliente: z.object({
      nome: z.string().min(1),
      telefone: z.string().min(1).optional(),
    }),
    motivoDoCancelamento: z.string().min(1).optional(),
  }),
);

export type PedidoDoAdmin = z.infer<typeof pedidoDoAdminSchema>;

export const MOTIVO_DO_CANCELAMENTO_MAXIMO = 120;

/** Corpo do cancelamento: o motivo é obrigatório (1 a 120 caracteres, sem espaços nas pontas). */
export const cancelarPedidoSchema = z.strictObject({
  motivo: z.string().trim().min(1).max(MOTIVO_DO_CANCELAMENTO_MAXIMO),
});

export type CancelarPedido = z.infer<typeof cancelarPedidoSchema>;
