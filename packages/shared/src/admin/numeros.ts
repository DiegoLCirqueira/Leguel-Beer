import { z } from "zod";
import { statusDoPedidoSchema } from "../pedido/status.js";

/** Só 7 ou 30 dias, contando hoje; sem `dias`, vale 7. */
export const consultaDeNumerosSchema = z.object({
  dias: z.enum(["7", "30"]).default("7").transform(Number),
});

export type ConsultaDeNumeros = z.infer<typeof consultaDeNumerosSchema>;

/** Pedidos em números: só contagens, sem dinheiro nem dado do cliente. */
export const numerosDoAdminSchema = z.object({
  dias: z.int().positive(),
  totalDePedidos: z.int().nonnegative(),
  /** Os seis status, na ordem do fluxo, com 0 onde não há pedido. */
  porStatus: z.array(z.object({ status: statusDoPedidoSchema, quantidade: z.int().nonnegative() })),
  /** Até 5 cervejas, da mais pedida para a menos (empate: pelo nome). */
  maisPedidas: z
    .array(
      z.object({
        cervejaId: z.string().min(1),
        nome: z.string().min(1),
        unidades: z.int().positive(),
      }),
    )
    .max(5),
});

export type NumerosDoAdmin = z.infer<typeof numerosDoAdminSchema>;
