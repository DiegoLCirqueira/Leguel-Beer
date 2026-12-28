import { Module } from "@nestjs/common";
import { PrismaService } from "../../common/prisma/prisma.service.js";
import { STOCK_REPOSITORY } from "./admin.tokens.js";
import { GetAdminNumbers } from "./application/get-admin-numbers.js";
import { GetAdminSummary } from "./application/get-admin-summary.js";
import type { StockRepository } from "./domain/stock.js";
import { PrismaAdminNumbersReader } from "./infrastructure/prisma-admin-numbers-reader.js";
import { PrismaAdminSummaryReader } from "./infrastructure/prisma-admin-summary-reader.js";
import { PrismaStockRepository } from "./infrastructure/prisma-stock-repository.js";
import { AdminNumbersController } from "./presentation/admin-numbers.controller.js";
import { AdminStockController } from "./presentation/admin-stock.controller.js";
import { AdminSummaryController } from "./presentation/admin-summary.controller.js";

@Module({
  controllers: [AdminSummaryController, AdminStockController, AdminNumbersController],
  providers: [
    {
      provide: GetAdminNumbers,
      useFactory: (prisma: PrismaService) =>
        new GetAdminNumbers(new PrismaAdminNumbersReader(prisma), () => new Date()),
      inject: [PrismaService],
    },
    {
      provide: STOCK_REPOSITORY,
      useFactory: (prisma: PrismaService) => new PrismaStockRepository(prisma),
      inject: [PrismaService],
    },
    {
      provide: GetAdminSummary,
      useFactory: (prisma: PrismaService, stock: StockRepository) =>
        new GetAdminSummary(new PrismaAdminSummaryReader(prisma, stock), () => new Date()),
      inject: [PrismaService, STOCK_REPOSITORY],
    },
  ],
})
export class AdminModule {}
