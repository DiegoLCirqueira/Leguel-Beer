import type { Coordinates } from "./address.js";
import type { DeliverySettings } from "./delivery-settings-repository.js";

/** O endereço da origem como o admin o editou (CEP só com dígitos). */
export interface OriginAddress {
  readonly zip: string;
  readonly street: string;
  readonly number: string;
  readonly district: string;
  readonly city: string;
}

export interface DeliverySettingsForAdmin {
  readonly settings: DeliverySettings;
  /** `null` enquanto a origem só tem as coordenadas do seed. */
  readonly originAddress: OriginAddress | null;
}

export interface SaveDeliverySettingsInput {
  readonly taxaBaseCentavos: number;
  readonly valorPorKmCentavos: number;
  readonly raioMaximoMetros: number;
  readonly freteGratisMinimoCentavos: number;
  readonly originAddress: OriginAddress;
  /** As coordenadas do endereço acima, calculadas pelo serviço de mapas. */
  readonly originCoordinates: Coordinates;
}

/** Leitura e gravação das configurações de entrega pelo admin. */
export interface DeliverySettingsAdmin {
  getForAdmin(): Promise<DeliverySettingsForAdmin>;
  /** Grava valores, endereço e coordenadas numa só escrita: nunca um sem o outro. */
  save(input: SaveDeliverySettingsInput): Promise<void>;
}
