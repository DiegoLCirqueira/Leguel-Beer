import type { AccountFridgeRepository } from "../domain/account-fridge-repository.js";
import type { FridgeRevalidation } from "../domain/fridge-revalidation.js";
import type { RevalidateFridge } from "./revalidate-fridge.js";

/**
 * A Geladeira da conta com preço e estoque atuais, sem gravar os ajustes: quem só consulta (a prévia
 * do cupom) não pode consumir o aviso que o checkout ainda vai mostrar.
 */
export class PeekAccountFridge {
  constructor(
    private readonly revalidate: RevalidateFridge,
    private readonly fridges: AccountFridgeRepository,
  ) {}

  async execute(profileId: string): Promise<FridgeRevalidation> {
    return this.revalidate.execute(await this.fridges.find(profileId));
  }
}
