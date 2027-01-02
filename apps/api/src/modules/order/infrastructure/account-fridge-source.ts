import type { GetAccountFridge } from "../../fridge/application/get-account-fridge.js";
import { toGeladeiraResponse } from "../../fridge/presentation/fridge.mapper.js";
import type { FridgeRevalidation } from "../../fridge/domain/fridge-revalidation.js";
import type { FridgeLine, FridgeSource } from "../domain/create-order-ports.js";

/** Os itens revalidados como o pedido os usa. */
export function fridgeLinesOf({ items }: FridgeRevalidation): FridgeLine[] {
  return items.map(({ beer, quantity }) => ({
    beerId: beer.id,
    name: beer.name,
    priceCents: beer.priceCents,
    quantity,
  }));
}

/**
 * A Geladeira da conta revalidada pela API. A revalidação grava os ajustes na Geladeira em transação
 * própria, fora da transação do pedido: eles sobrevivem ao rollback de `TOTAL_CHANGED` e `OUT_OF_STOCK`.
 */
export class AccountFridgeSource implements FridgeSource {
  constructor(private readonly fridge: GetAccountFridge) {}

  async revalidated(ownerId: string): ReturnType<FridgeSource["revalidated"]> {
    const revalidation = await this.fridge.execute(ownerId);
    return {
      lines: fridgeLinesOf(revalidation),
      adjustments: toGeladeiraResponse(revalidation).ajustes,
    };
  }
}
