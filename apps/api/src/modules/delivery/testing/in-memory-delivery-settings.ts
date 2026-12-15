import { ORIGIN } from "./factories.js";
import type {
  DeliverySettingsAdmin,
  DeliverySettingsForAdmin,
  SaveDeliverySettingsInput,
} from "../domain/delivery-settings-admin.js";
import type { DeliverySettingsRepository } from "../domain/delivery-settings-repository.js";

/** As configurações em memória: o que o seed cria (sem endereço da origem) até alguém gravar. */
export class InMemoryDeliverySettings implements DeliverySettingsAdmin, DeliverySettingsRepository {
  saves = 0;
  private state: DeliverySettingsForAdmin = {
    settings: {
      taxaBaseCentavos: 500,
      valorPorKmCentavos: 150,
      raioMaximoMetros: 25_000,
      freteGratisMinimoCentavos: 15_000,
      origem: ORIGIN,
    },
    originAddress: null,
  };

  async get() {
    return this.state.settings;
  }

  async getForAdmin(): Promise<DeliverySettingsForAdmin> {
    return this.state;
  }

  async save(input: SaveDeliverySettingsInput): Promise<void> {
    this.saves += 1;
    this.state = {
      settings: {
        taxaBaseCentavos: input.taxaBaseCentavos,
        valorPorKmCentavos: input.valorPorKmCentavos,
        raioMaximoMetros: input.raioMaximoMetros,
        freteGratisMinimoCentavos: input.freteGratisMinimoCentavos,
        origem: input.originCoordinates,
      },
      originAddress: input.originAddress,
    };
  }
}
