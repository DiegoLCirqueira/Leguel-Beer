import type { ModoDeEntrega, StatusDoPedido } from "@leguele/shared";
import type { AppliedCoupon } from "./apply-coupon.js";

/** Posição na lista "Meus pedidos": do mais recente ao mais antigo, desempatando pelo id. */
export interface OrderCursor {
  createdAt: Date;
  id: string;
}

/** O que um card de "Meus pedidos" mostra. */
export interface OrderListRow {
  id: string;
  number: string;
  status: StatusDoPedido;
  createdAt: Date;
  itemCount: number;
  beerNames: string[];
  totalCents: number;
}

export interface OrderDetailRow {
  id: string;
  number: string;
  status: StatusDoPedido;
  createdAt: Date;
  expiresAt: Date;
  /** Entrega ou retirada; pedido antigo vale entrega. */
  mode: ModoDeEntrega;
  payment: { tipo: "pix" } | { tipo: "boleto" } | { tipo: "cartao"; parcelas: number };
  items: {
    beerId: string;
    name: string;
    priceCents: number;
    quantity: number;
    /** Volume e imagem ATUAIS da cerveja (nome e preço são os da compra); imagem nula = padrão da categoria. */
    volumeMl: number;
    imageUrl: string | null;
  }[];
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  /** Ausente em pedido sem cupom. */
  coupon?: AppliedCoupon;
  /** Cópia do endereço; nula na retirada. */
  shipTo: {
    zip: string;
    street: string;
    number: string;
    complement: string | null;
    district: string;
    city: string;
    state: string;
  } | null;
  /** Do mais antigo ao mais recente. */
  history: { status: StatusDoPedido; at: Date }[];
}

/** Leitura dos pedidos de um cliente: nunca devolve pedido de outro. */
export interface OrderReader {
  /** Até `limit` pedidos do cliente, do mais recente ao mais antigo, depois do cursor. */
  listOwned(
    ownerId: string,
    page: { after: OrderCursor | null; limit: number; status?: StatusDoPedido },
  ): Promise<OrderListRow[]>;

  /** Um pedido do cliente; `null` se não existe ou é de outro. */
  findOwned(ownerId: string, orderId: string): Promise<OrderDetailRow | null>;

  /** Até `limit` ids (os mais antigos primeiro) dos pedidos do cliente aguardando pagamento cuja validade já passou em `at`. */
  findDueOwnedIds(ownerId: string, at: Date, limit: number): Promise<string[]>;
}
