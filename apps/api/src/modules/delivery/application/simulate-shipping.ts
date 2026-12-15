import { calcularFrete, type SimulacaoDeFrete, type SimularFrete } from "@leguele/shared";
import { AddressNotLocatedError } from "../domain/address-errors.js";
import type { DeliverySettingsRepository } from "../domain/delivery-settings-repository.js";
import {
  validCoordinates,
  validDistanceMeters,
  type Geocoder,
  type RouteCalculator,
} from "../domain/maps.js";

/**
 * Simulador do admin: cota um destino e um subtotal com as configurações salvas. Só lê: não grava
 * endereço, distância nem configuração.
 */
export class SimulateShipping {
  constructor(
    private readonly settings: DeliverySettingsRepository,
    private readonly geocoder: Geocoder,
    private readonly router: RouteCalculator,
  ) {}

  async execute(input: SimularFrete): Promise<SimulacaoDeFrete> {
    const config = await this.settings.get();
    const { destino } = input;
    const destination =
      destino.tipo === "origem"
        ? config.origem
        : await this.geocoder.geocode({
            street: destino.rua,
            number: destino.numero,
            district: destino.bairro,
            city: destino.cidade,
            state: "AL",
            zip: destino.cep,
          });
    if (!destination) throw new AddressNotLocatedError();
    validCoordinates(destination);

    const distanceMeters = validDistanceMeters(
      await this.router.routeDistanceMeters(config.origem, destination),
    );
    // Sem rota até a cervejaria: fora da área, e a distância nunca é inventada.
    if (distanceMeters === null) return { naArea: false, distanciaMetros: null };

    const frete = calcularFrete(
      { distanciaMetros: distanceMeters, subtotalCentavos: input.subtotalCentavos },
      config,
    );
    return frete.naArea
      ? { ...frete, distanciaMetros: distanceMeters }
      : { naArea: false, distanciaMetros: distanceMeters };
  }
}
