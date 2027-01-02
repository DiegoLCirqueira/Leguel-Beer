import { Body, Controller, HttpCode, Post, UseGuards } from "@nestjs/common";
import {
  ApiConflictResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from "@nestjs/swagger";
import {
  previaDoCupomRequestSchema,
  previaDoCupomSchema,
  type PreviaDoCupom,
} from "@leguele/shared";
import {
  AccountRateLimit,
  AccountRateLimitGuard,
} from "../../../common/http/account-rate-limit.guard.js";
import { zodDto } from "../../../common/validation/zod-dto.js";
import type { AuthorizedUser } from "../../account/application/authorize-request.js";
import { Authenticated, CurrentUser } from "../../account/presentation/access.decorators.js";
import { PreviewCoupon } from "../application/preview-coupon.js";
import { withOrderErrors } from "./order-http-errors.js";

class PreviaDoCupomDto extends zodDto(previaDoCupomRequestSchema) {}

/** Contra adivinhação de código: 10 tentativas por conta por minuto. */
const PREVIEW_LIMIT = {
  group: "coupon-preview",
  limit: 10,
  windowMs: 60_000,
  message: "Muitas tentativas. Aguarde um minuto.",
};

@ApiTags("pedidos")
@Authenticated()
@Controller("me/cupom")
export class CouponPreviewController {
  constructor(private readonly previewCoupon: PreviewCoupon) {}

  @Post()
  @HttpCode(200)
  @UseGuards(AccountRateLimitGuard)
  @AccountRateLimit(PREVIEW_LIMIT)
  @ApiOperation({
    summary: "Prévia do cupom sobre a Geladeira da conta",
    description:
      "Calcula o desconto com os preços atuais, sem gastar uso nem gravar nada. O desconto vale só sobre as cervejas; quem decide de novo é a criação do pedido. 10 por minuto por conta.",
  })
  @ApiOkResponse({ description: "Formato `previaDoCupomSchema`." })
  @ApiConflictResponse({ description: "COUPON_REJECTED, com `motivo` e a mensagem do cliente." })
  @ApiUnprocessableEntityResponse({ description: "EMPTY_FRIDGE." })
  async preview(
    @CurrentUser() user: AuthorizedUser,
    @Body() body: PreviaDoCupomDto,
  ): Promise<PreviaDoCupom> {
    const { codigo } = body as { codigo: string };
    const preview = await withOrderErrors(() => this.previewCoupon.execute(user.id, codigo));
    return previaDoCupomSchema.parse(preview);
  }
}
