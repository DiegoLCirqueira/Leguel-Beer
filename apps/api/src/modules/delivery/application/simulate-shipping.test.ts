import { describe, expect, it } from "vitest";
import { AddressNotLocatedError } from "../domain/address-errors.js";
import { MapsUnavailableError } from "../domain/maps.js";
import { ORIGIN } from "../testing/factories.js";
import { FakeGeocoder, FakeRouteCalculator } from "../testing/fake-maps.js";
import { InMemoryDeliverySettings } from "../testing/in-memory-delivery-settings.js";
import { SimulateShipping } from "./simulate-shipping.js";

const ENDERECO = {
  tipo: "endereco",
  cep: "57035000",
  rua: "Rua do Sol",
  numero: "100",
  bairro: "Farol",
  cidade: "Maceió",
} as const;

function setup(
  route: ConstructorParameters<typeof FakeRouteCalculator>[0] = 5_200,
  geocode?: ConstructorParameters<typeof FakeGeocoder>[0],
) {
  const settings = new InMemoryDeliverySettings();
  const geocoder = new FakeGeocoder(geocode);
  const router = new FakeRouteCalculator(route);
  return { settings, geocoder, router, simulate: new SimulateShipping(settings, geocoder, router) };
}

describe("SimulateShipping", () => {
  it("endereço: geocodifica em Alagoas, calcula a rota desde a origem salva e cota com as configurações salvas", async () => {
    const { simulate, geocoder, router } = setup(5_200, { latitude: -9.66, longitude: -35.74 });

    const result = await simulate.execute({ destino: ENDERECO, subtotalCentavos: 9_050 });

    // 500 + 150 × 5,2 = R$ 12,80, arredondado para cima ao passo de R$ 0,50.
    expect(result).toEqual({
      naArea: true,
      distanciaMetros: 5_200,
      freteCentavos: 1_300,
      gratis: false,
    });
    expect(geocoder.received[0]).toMatchObject({ state: "AL", zip: "57035000", city: "Maceió" });
    expect(router.received).toEqual([
      { origin: ORIGIN, destination: { latitude: -9.66, longitude: -35.74 } },
    ]);
  });

  it("a origem como teste não chama o geocodificador e usa as coordenadas da origem", async () => {
    const { simulate, geocoder, router } = setup(0);

    const result = await simulate.execute({ destino: { tipo: "origem" }, subtotalCentavos: 0 });

    expect(result).toEqual({ naArea: true, distanciaMetros: 0, freteCentavos: 500, gratis: false });
    expect(geocoder.received).toEqual([]);
    expect(router.received).toEqual([{ origin: ORIGIN, destination: ORIGIN }]);
  });

  it("subtotal no mínimo do frete grátis: Grátis", async () => {
    const { simulate } = setup(5_200, { latitude: -9.66, longitude: -35.74 });

    expect(await simulate.execute({ destino: ENDERECO, subtotalCentavos: 15_000 })).toEqual({
      naArea: true,
      distanciaMetros: 5_200,
      freteCentavos: 0,
      gratis: true,
    });
  });

  it("acima do raio: fora da área, com a distância; sem rota: fora da área e distância nula", async () => {
    expect(
      await setup(25_001, { latitude: -9.66, longitude: -35.74 }).simulate.execute({
        destino: ENDERECO,
        subtotalCentavos: 0,
      }),
    ).toEqual({ naArea: false, distanciaMetros: 25_001 });
    expect(
      await setup(null, { latitude: -9.66, longitude: -35.74 }).simulate.execute({
        destino: ENDERECO,
        subtotalCentavos: 0,
      }),
    ).toEqual({ naArea: false, distanciaMetros: null });
  });

  it("endereço não encontrado e mapas fora do ar viram os erros de endereço", async () => {
    await expect(
      setup(5_200, null).simulate.execute({ destino: ENDERECO, subtotalCentavos: 0 }),
    ).rejects.toBeInstanceOf(AddressNotLocatedError);
    await expect(
      setup(5_200, "unavailable").simulate.execute({ destino: ENDERECO, subtotalCentavos: 0 }),
    ).rejects.toBeInstanceOf(MapsUnavailableError);
    await expect(
      setup("unavailable", { latitude: -9.66, longitude: -35.74 }).simulate.execute({
        destino: ENDERECO,
        subtotalCentavos: 0,
      }),
    ).rejects.toBeInstanceOf(MapsUnavailableError);
  });

  it("não grava nada", async () => {
    const { simulate, settings } = setup(5_200, { latitude: -9.66, longitude: -35.74 });

    await simulate.execute({ destino: ENDERECO, subtotalCentavos: 0 });

    expect(settings.saves).toBe(0);
  });
});
