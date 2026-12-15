import { STATUS_DO_PEDIDO, type StatusDoPedido } from "@leguele/shared";
import { describe, expect, it } from "vitest";
import { ADMIN_ADVANCES, canCancelOrder, type AdminAdvance } from "./order-status-machine.js";

const VALID: Record<AdminAdvance, [StatusDoPedido, StatusDoPedido]> = {
  "iniciar-preparo": ["pago", "em-preparo"],
  "saiu-para-entrega": ["em-preparo", "saiu-para-entrega"],
  "marcar-como-entregue": ["saiu-para-entrega", "entregue"],
};

describe("máquina de status do admin", () => {
  for (const [action, [from, to]] of Object.entries(VALID) as [
    AdminAdvance,
    [StatusDoPedido, StatusDoPedido],
  ][]) {
    it(`${action}: só de "${from}" para "${to}"`, () => {
      expect(ADMIN_ADVANCES[action]).toEqual({ from, to });
    });
  }

  it("só há as três ações de avançar, e nenhuma sai de aguardando pagamento nem de cancelado", () => {
    expect(Object.keys(ADMIN_ADVANCES).sort()).toEqual(Object.keys(VALID).sort());
    for (const { from, to } of Object.values(ADMIN_ADVANCES)) {
      expect(from).not.toBe("aguardando-pagamento");
      expect(from).not.toBe("cancelado");
      expect(to).not.toBe("cancelado");
    }
  });

  it("cancela só de aguardando pagamento, pago e em preparo", () => {
    const cancelable = STATUS_DO_PEDIDO.filter(canCancelOrder);

    expect(cancelable).toEqual(["aguardando-pagamento", "pago", "em-preparo"]);
  });
});
