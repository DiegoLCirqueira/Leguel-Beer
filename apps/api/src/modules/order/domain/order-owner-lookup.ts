/** Posse do pedido: a rota do cliente só age no pedido da própria conta. */
export interface OrderOwnerLookup {
  /** Verdadeiro só se o pedido existe e é da conta `ownerId`; inexistente e alheio dão o mesmo `false`. */
  isOwnedBy(orderId: string, ownerId: string): Promise<boolean>;
}
