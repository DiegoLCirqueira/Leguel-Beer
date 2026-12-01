import type { PrismaService } from "../../../common/prisma/prisma.service.js";
import type { OrderOwnerLookup } from "../domain/order-owner-lookup.js";

export class PrismaOrderOwnerLookup implements OrderOwnerLookup {
  constructor(private readonly prisma: PrismaService) {}

  async isOwnedBy(orderId: string, ownerId: string): Promise<boolean> {
    return (await this.prisma.order.count({ where: { id: orderId, profileId: ownerId } })) === 1;
  }
}
