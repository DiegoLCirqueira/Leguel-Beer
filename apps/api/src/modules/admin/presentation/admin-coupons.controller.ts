import {
  Body,
  Controller,
  Get,
  Inject,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { ApiCreatedResponse, ApiNotFoundResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { createCouponSchema, type AdminCoupon } from "@leguele/shared";
import { z } from "zod";
import {
  AccountRateLimit,
  AccountRateLimitGuard,
} from "../../../common/http/account-rate-limit.guard.js";
import { zodDto } from "../../../common/validation/zod-dto.js";
import { Roles } from "../../account/presentation/access.decorators.js";
import { AdminCoupons } from "../application/admin-coupons.js";

class CreateCouponDto extends zodDto(createCouponSchema) {}
class SetCouponActiveDto extends zodDto(z.strictObject({ ativo: z.boolean() })) {}
const WRITE_LIMIT = { group: "admin-coupon-write", limit: 30, windowMs: 60_000 };

@ApiTags("admin-cupons")
@Roles("admin")
@Controller("admin/cupons")
export class AdminCouponsController {
  constructor(@Inject(AdminCoupons) private readonly coupons: AdminCoupons) {}
  @Get()
  @ApiOperation({ summary: "Lista cupons e sua situação atual" })
  list(): Promise<AdminCoupon[]> {
    return this.coupons.list();
  }
  @Post()
  @UseGuards(AccountRateLimitGuard)
  @AccountRateLimit(WRITE_LIMIT)
  @ApiOperation({ summary: "Cria um cupom ativo com código único" })
  @ApiCreatedResponse({ description: "Formato adminCouponSchema." })
  create(@Body() input: CreateCouponDto): Promise<AdminCoupon> {
    return this.coupons.create(input);
  }
  @Patch(":id/ativacao")
  @UseGuards(AccountRateLimitGuard)
  @AccountRateLimit(WRITE_LIMIT)
  @ApiOperation({ summary: "Ativa ou desativa um cupom" })
  @ApiNotFoundResponse({ description: "Cupom não encontrado." })
  async setActive(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() input: SetCouponActiveDto,
  ): Promise<AdminCoupon> {
    const coupon = await this.coupons.setActive(id, input.ativo);
    if (!coupon) throw new NotFoundException("Cupom não encontrado.");
    return coupon;
  }
}
