import { z } from "zod";

/** O início do admin: os dois alertas e os números de hoje (dia de Maceió). */
export const resumoDoAdminSchema = z.object({
  cervejasComEstoqueBaixo: z.int().nonnegative(),
  pedidosPagosAguardandoPreparo: z.int().nonnegative(),
  /** Pedidos criados hoje, em qualquer status. */
  pedidosDeHoje: z.int().nonnegative(),
  /** Em centavos: soma dos totais de hoje em Pago, Em preparo, Saiu para entrega e Entregue. */
  faturamentoHoje: z.int().nonnegative(),
});

export type ResumoDoAdmin = z.infer<typeof resumoDoAdminSchema>;
