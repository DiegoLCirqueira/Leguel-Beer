import type { ConfiguracoesDeEntrega } from "@leguele/shared";
import { describe, expect, it } from "vitest";
import { AddressNotLocatedError } from "../domain/address-errors.js";
import { MapsUnavailableError } from "../domain/maps.js";
import { FakeGeocoder } from "../testing/fake-maps.js";
import { InMemoryDeliverySettings } from "../testing/in-memory-delivery-settings.js";
import { GetAdminDeliveryConfig, UpdateDeliveryConfig } from "./admin-delivery-config.js";

const ENTRADA: ConfiguracoesDeEntrega = {
  origem: { cep: "57035000", rua: "Rua do Sol", numero: "100", bairro: "Farol", cidade: "Maceió" },
  taxaBaseCentavos: 800,
  valorPorKmCentavos: 200,
  raioMaximoKm: 15,
  freteGratisMinimoCentavos: 20_000,
};

function setup(outcome?: ConstructorParameters<typeof FakeGeocoder>[0]) {
  const settings = new InMemoryDeliverySettings();
  const geocoder = new FakeGeocoder(outcome);
  return {
    settings,
    geocoder,
    get: new GetAdminDeliveryConfig(settings),
    update: new UpdateDeliveryConfig(
      settings,
      settings,
      geocoder,
      new GetAdminDeliveryConfig(settings),
    ),
  };
}

describe("GetAdminDeliveryConfig", () => {
  it("com o valor inicial do seed: raio em km e a origem em branco (null)", async () => {
    const { get } = setup();

    expect(await get.execute()).toEqual({
      origem: null,
      taxaBaseCentavos: 500,
      valorPorKmCentavos: 150,
      raioMaximoKm: 25,
      freteGratisMinimoCentavos: 15_000,
    });
  });
});

describe("UpdateDeliveryConfig", () => {
  it("geocodifica a origem em Alagoas, grava valores, endereço e coordenadas e devolve o que ficou salvo", async () => {
    const { update, geocoder, settings } = setup({ latitude: -9.65, longitude: -35.74 });

    const saved = await update.execute(ENTRADA);

    expect(geocoder.received).toEqual([
      {
        street: "Rua do Sol",
        number: "100",
        district: "Farol",
        city: "Maceió",
        state: "AL",
        zip: "57035000",
      },
    ]);
    expect(saved).toEqual(ENTRADA);
    expect((await settings.get()).raioMaximoMetros).toBe(15_000);
    expect((await settings.get()).origem).toEqual({ latitude: -9.65, longitude: -35.74 });
  });

  it("mapas fora do ar: o erro sobe e nada é salvo", async () => {
    const { update, settings } = setup("unavailable");

    await expect(update.execute(ENTRADA)).rejects.toBeInstanceOf(MapsUnavailableError);

    expect(settings.saves).toBe(0);
    expect((await settings.get()).taxaBaseCentavos).toBe(500);
  });

  it("endereço não encontrado: 422 de endereço e nada é salvo", async () => {
    const { update, settings } = setup(null);

    await expect(update.execute(ENTRADA)).rejects.toBeInstanceOf(AddressNotLocatedError);

    expect(settings.saves).toBe(0);
  });

  it("coordenada fora de faixa devolvida pelos mapas é tratada como mapas fora do ar", async () => {
    const { update, settings } = setup({ latitude: 999, longitude: 0 });

    await expect(update.execute(ENTRADA)).rejects.toBeInstanceOf(MapsUnavailableError);

    expect(settings.saves).toBe(0);
  });
});
