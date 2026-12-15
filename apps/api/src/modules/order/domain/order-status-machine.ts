import type { StatusDoPedido } from "@leguele/shared";

/** As três ações de avançar do admin, só para a frente ([[admin]], "Transições"). */
export type AdminAdvance = "iniciar-preparo" | "saiu-para-entrega" | "marcar-como-entregue";

export const ADMIN_ADVANCES: Record<
  AdminAdvance,
  { readonly from: StatusDoPedido; readonly to: StatusDoPedido }
> = {
  "iniciar-preparo": { from: "pago", to: "em-preparo" },
  "saiu-para-entrega": { from: "em-preparo", to: "saiu-para-entrega" },
  "marcar-como-entregue": { from: "saiu-para-entrega", to: "entregue" },
};

const CANCELABLE: readonly StatusDoPedido[] = ["aguardando-pagamento", "pago", "em-preparo"];

/** O admin cancela só antes de o pedido sair para a entrega. */
export function canCancelOrder(status: StatusDoPedido): boolean {
  return CANCELABLE.includes(status);
}
