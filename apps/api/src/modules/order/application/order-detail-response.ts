import type { PedidoDoCliente } from "@leguele/shared";
import type { OrderDetailRow } from "../domain/order-reader.js";

/** O pedido no formato do contrato de leitura (cliente e admin); nunca leva o motivo do cancelamento. */
export function orderDetailResponse(order: OrderDetailRow): PedidoDoCliente {
  return {
    id: order.id,
    numero: order.number,
    status: order.status,
    criadoEm: order.createdAt.toISOString(),
    validoAte: order.expiresAt.toISOString(),
    modo: order.mode,
    pagamento: order.payment,
    itens: order.items.map((item) => ({
      cervejaId: item.beerId,
      nome: item.name,
      precoCentavos: item.priceCents,
      quantidade: item.quantity,
      volumeMl: item.volumeMl,
      imagemUrl: item.imageUrl,
    })),
    subtotalCentavos: order.subtotalCents,
    freteCentavos: order.shippingCents,
    ...(order.coupon
      ? { cupom: order.coupon.code, descontoCentavos: order.coupon.discountCents }
      : {}),
    totalCentavos: order.totalCents,
    ...(order.shipTo
      ? {
          enderecoDeEntrega: {
            cep: order.shipTo.zip,
            rua: order.shipTo.street,
            numero: order.shipTo.number,
            ...(order.shipTo.complement ? { complemento: order.shipTo.complement } : {}),
            bairro: order.shipTo.district,
            cidade: order.shipTo.city,
            uf: order.shipTo.state,
          },
        }
      : {}),
    historico: order.history.map((change) => ({
      status: change.status,
      em: change.at.toISOString(),
    })),
  };
}
