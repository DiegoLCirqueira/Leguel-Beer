import type { ConfiguracaoPublicaDeEntrega } from "@leguele/shared";
import type { DeliverySettingsRepository } from "../domain/delivery-settings-repository.js";

/** As quatro regras de frete que a página Entregas mostra; a origem da cervejaria não sai. */
export class GetPublicDeliveryConfig {
  constructor(private readonly settings: DeliverySettingsRepository) {}

  async execute(): Promise<ConfiguracaoPublicaDeEntrega> {
    const config = await this.settings.get();
    return {
      taxaBaseCentavos: config.taxaBaseCentavos,
      valorPorKmCentavos: config.valorPorKmCentavos,
      raioMaximoMetros: config.raioMaximoMetros,
      freteGratisMinimoCentavos: config.freteGratisMinimoCentavos,
    };
  }
}
