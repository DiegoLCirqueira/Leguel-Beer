import { Injectable, type OnModuleDestroy } from "@nestjs/common";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client.js";
import { poolConfigFromEnv } from "./pool-config.js";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor() {
    super({ adapter: new PrismaPg(poolConfigFromEnv(process.env)) });
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
