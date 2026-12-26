import { Module } from "@nestjs/common";
import { AppLogger } from "../../common/logging/app-logger.js";
import { PrismaService } from "../../common/prisma/prisma.service.js";
import { DATABASE_HEALTH } from "./application/database-health.js";
import { PrismaDatabaseHealth } from "./infrastructure/prisma-database-health.js";
import { LiveController } from "./presentation/live.controller.js";
import { HealthController } from "./presentation/health.controller.js";

@Module({
  controllers: [HealthController, LiveController],
  providers: [
    {
      provide: DATABASE_HEALTH,
      useFactory: (prisma: PrismaService, logger: AppLogger) =>
        new PrismaDatabaseHealth(prisma, logger),
      inject: [PrismaService, AppLogger],
    },
  ],
})
export class HealthModule {}
