import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { PrismaService } from "../../../common/prisma/prisma.service.js";
import { resetDatabase } from "../../../common/testing/database.js";
import type { SaveDeliverySettingsInput } from "../domain/delivery-settings-admin.js";
import { DeliverySettingsNotConfiguredError } from "../domain/delivery-settings-repository.js";
import { PrismaDeliverySettingsRepository } from "./prisma-delivery-settings-repository.js";

const SEED = {
  originLatitude: -9.6649,
  originLongitude: -35.7313,
  baseFeeCents: 500,
  perKmFeeCents: 150,
  maxRadiusMeters: 25_000,
  freeShippingMinimumCents: 15_000,
};

const NOVA: SaveDeliverySettingsInput = {
  taxaBaseCentavos: 800,
  valorPorKmCentavos: 200,
  raioMaximoMetros: 15_000,
  freteGratisMinimoCentavos: 20_000,
  originAddress: {
    zip: "57035000",
    street: "Rua do Sol",
    number: "100",
    district: "Farol",
    city: "Maceió",
  },
  originCoordinates: { latitude: -9.65, longitude: -35.74 },
};

describe("PrismaDeliverySettingsRepository, lado do admin (banco real)", () => {
  const prisma = new PrismaService();
  const repository = new PrismaDeliverySettingsRepository(prisma);

  beforeEach(() => resetDatabase(prisma));
  afterAll(() => prisma.onModuleDestroy());

  it("com o valor inicial do seed, o endereço da origem vem nulo", async () => {
    await prisma.deliverySettings.create({ data: { id: 1, ...SEED } });

    const { settings, originAddress } = await repository.getForAdmin();

    expect(originAddress).toBeNull();
    expect(settings.origem).toEqual({ latitude: -9.6649, longitude: -35.7313 });
  });

  it("grava valores, endereço e coordenadas juntos, e o get() das cotações já vê a mudança", async () => {
    await prisma.deliverySettings.create({ data: { id: 1, ...SEED } });

    await repository.save(NOVA);

    expect(await repository.getForAdmin()).toEqual({
      settings: {
        taxaBaseCentavos: 800,
        valorPorKmCentavos: 200,
        raioMaximoMetros: 15_000,
        freteGratisMinimoCentavos: 20_000,
        origem: { latitude: -9.65, longitude: -35.74 },
      },
      originAddress: NOVA.originAddress,
    });
    expect(await repository.get()).toMatchObject({
      valorPorKmCentavos: 200,
      origem: { latitude: -9.65, longitude: -35.74 },
    });
  });

  it("sem as configurações criadas, ler falha com erro claro e gravar as cria", async () => {
    await expect(repository.getForAdmin()).rejects.toBeInstanceOf(
      DeliverySettingsNotConfiguredError,
    );

    await repository.save(NOVA);

    expect((await repository.getForAdmin()).settings.taxaBaseCentavos).toBe(800);
    expect(await prisma.deliverySettings.count()).toBe(1);
  });
});
