import type { PrismaService } from "../../../common/prisma/prisma.service.js";
import type {
  DeliverySettingsAdmin,
  DeliverySettingsForAdmin,
  SaveDeliverySettingsInput,
} from "../domain/delivery-settings-admin.js";
import {
  DeliverySettingsNotConfiguredError,
  type DeliverySettings,
  type DeliverySettingsRepository,
} from "../domain/delivery-settings-repository.js";

export class PrismaDeliverySettingsRepository
  implements DeliverySettingsRepository, DeliverySettingsAdmin
{
  constructor(private readonly prisma: PrismaService) {}

  async get(): Promise<DeliverySettings> {
    return (await this.getForAdmin()).settings;
  }

  async getForAdmin(): Promise<DeliverySettingsForAdmin> {
    const row = await this.prisma.deliverySettings.findUnique({ where: { id: 1 } });
    if (!row) throw new DeliverySettingsNotConfiguredError();
    return {
      settings: {
        taxaBaseCentavos: row.baseFeeCents,
        valorPorKmCentavos: row.perKmFeeCents,
        raioMaximoMetros: row.maxRadiusMeters,
        freteGratisMinimoCentavos: row.freeShippingMinimumCents,
        origem: { latitude: row.originLatitude, longitude: row.originLongitude },
      },
      originAddress:
        row.originZip !== null &&
        row.originStreet !== null &&
        row.originNumber !== null &&
        row.originDistrict !== null &&
        row.originCity !== null
          ? {
              zip: row.originZip,
              street: row.originStreet,
              number: row.originNumber,
              district: row.originDistrict,
              city: row.originCity,
            }
          : null,
    };
  }

  async save(input: SaveDeliverySettingsInput): Promise<void> {
    const data = {
      baseFeeCents: input.taxaBaseCentavos,
      perKmFeeCents: input.valorPorKmCentavos,
      maxRadiusMeters: input.raioMaximoMetros,
      freeShippingMinimumCents: input.freteGratisMinimoCentavos,
      originLatitude: input.originCoordinates.latitude,
      originLongitude: input.originCoordinates.longitude,
      originZip: input.originAddress.zip,
      originStreet: input.originAddress.street,
      originNumber: input.originAddress.number,
      originDistrict: input.originAddress.district,
      originCity: input.originAddress.city,
    };
    // Uma só escrita: valores, endereço e coordenadas nunca ficam pela metade.
    await this.prisma.deliverySettings.upsert({
      where: { id: 1 },
      create: { id: 1, ...data },
      update: data,
    });
  }
}
