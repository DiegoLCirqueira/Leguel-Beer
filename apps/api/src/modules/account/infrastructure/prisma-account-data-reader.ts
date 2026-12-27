import type { PrismaService } from "../../../common/prisma/prisma.service.js";
import {
  ITEM_BEER_PRESENTATION,
  orderDetailRowOf,
} from "../../order/infrastructure/prisma-order-reader.js";
import type { AccountData, AccountDataReader } from "../domain/account-data-reader.js";

/** Lê só o que é do dono: todo filtro leva o id da conta, e nada interno (reservas, chaves) é consultado. */
export class PrismaAccountDataReader implements AccountDataReader {
  constructor(private readonly prisma: PrismaService) {}

  async read(ownerId: string): Promise<AccountData> {
    const [addresses, fridge, orders] = await Promise.all([
      this.prisma.address.findMany({
        where: { profileId: ownerId },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      }),
      this.prisma.fridge.findUnique({
        where: { profileId: ownerId },
        include: {
          items: { orderBy: { position: "asc" }, include: { beer: { select: { name: true } } } },
        },
      }),
      this.prisma.order.findMany({
        where: { profileId: ownerId },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        include: {
          items: {
            orderBy: [{ name: "asc" }, { id: "asc" }],
            include: { beer: ITEM_BEER_PRESENTATION },
          },
          statusHistory: { orderBy: [{ createdAt: "asc" }, { id: "asc" }] },
        },
      }),
    ]);
    return {
      addresses: addresses.map((row) => ({
        id: row.id,
        nickname: row.nickname,
        zip: row.zip,
        street: row.street,
        number: row.number,
        complement: row.complement,
        district: row.district,
        city: row.city,
        state: row.state,
        isDefault: row.isDefault,
      })),
      fridgeItems: (fridge?.items ?? []).map((item) => ({
        beerId: item.beerId,
        beerName: item.beer.name,
        quantity: item.quantity,
      })),
      orders: orders.map(orderDetailRowOf),
    };
  }
}
