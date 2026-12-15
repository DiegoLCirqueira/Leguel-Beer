import type { ConfiguracoesDeEntrega, ConfiguracoesDeEntregaDoAdmin } from "@leguele/shared";
import { AddressNotLocatedError } from "../domain/address-errors.js";
import type { DeliverySettingsAdmin } from "../domain/delivery-settings-admin.js";
import { validCoordinates, type Geocoder } from "../domain/maps.js";

const METERS_PER_KM = 1000;

/** As configurações como o admin as edita: raio em km e a origem como endereço (ou `null` se nunca editada). */
export class GetAdminDeliveryConfig {
  constructor(private readonly settings: DeliverySettingsAdmin) {}

  async execute(): Promise<ConfiguracoesDeEntregaDoAdmin> {
    const { settings, originAddress } = await this.settings.getForAdmin();
    return {
      origem: originAddress
        ? {
            cep: originAddress.zip,
            rua: originAddress.street,
            numero: originAddress.number,
            bairro: originAddress.district,
            cidade: originAddress.city,
          }
        : null,
      taxaBaseCentavos: settings.taxaBaseCentavos,
      valorPorKmCentavos: settings.valorPorKmCentavos,
      raioMaximoKm: Math.max(1, Math.round(settings.raioMaximoMetros / METERS_PER_KM)),
      freteGratisMinimoCentavos: settings.freteGratisMinimoCentavos,
    };
  }
}

/** Salva as configurações: a origem é geocodificada antes e nada é gravado se os mapas falharem. */
export class UpdateDeliveryConfig {
  constructor(
    private readonly settings: DeliverySettingsAdmin,
    private readonly geocoder: Geocoder,
    private readonly current: Pick<GetAdminDeliveryConfig, "execute">,
  ) {}

  async execute(input: ConfiguracoesDeEntrega): Promise<ConfiguracoesDeEntregaDoAdmin> {
    const { origem } = input;
    // A loja só entrega em Alagoas (decisão 8 da spec de endereços): a origem também fica lá.
    const coordinates = await this.geocoder.geocode({
      street: origem.rua,
      number: origem.numero,
      district: origem.bairro,
      city: origem.cidade,
      state: "AL",
      zip: origem.cep,
    });
    if (!coordinates) throw new AddressNotLocatedError();
    validCoordinates(coordinates);

    await this.settings.save({
      taxaBaseCentavos: input.taxaBaseCentavos,
      valorPorKmCentavos: input.valorPorKmCentavos,
      raioMaximoMetros: input.raioMaximoKm * METERS_PER_KM,
      freteGratisMinimoCentavos: input.freteGratisMinimoCentavos,
      originAddress: {
        zip: origem.cep,
        street: origem.rua,
        number: origem.numero,
        district: origem.bairro,
        city: origem.cidade,
      },
      originCoordinates: coordinates,
    });
    return this.current.execute();
  }
}
