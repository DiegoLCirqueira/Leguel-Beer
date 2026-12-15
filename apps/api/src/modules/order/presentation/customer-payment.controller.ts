import { Controller, HttpCode, Param, ParseUUIDPipe, Post, UseGuards } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import { confirmacaoDoPagamentoSchema, type ConfirmacaoDoPagamento } from "@leguele/shared";
import {
  AccountRateLimit,
  AccountRateLimitGuard,
} from "../../../common/http/account-rate-limit.guard.js";
import type { AuthorizedUser } from "../../account/application/authorize-request.js";
import { Authenticated, CurrentUser } from "../../account/presentation/access.decorators.js";
import { ConfirmPayment } from "../application/confirm-payment.js";
import { withOrderErrors } from "./order-http-errors.js";

/** Confirmar pagamento é idempotente, mas mexe em estoque e e-mail: 10 por conta por minuto. */
const CONFIRM_LIMIT = { group: "order-confirm", limit: 10, windowMs: 60_000 };

/** O pedido é sempre o da conta do token: pedido de outro cliente responde o mesmo 404 de um id inexistente. */
@ApiTags("pedidos")
@Authenticated()
@Controller("me/pedidos")
export class CustomerPaymentController {
  constructor(private readonly confirmPayment: ConfirmPayment) {}

  @Post(":id/confirmar-pagamento")
  @HttpCode(200)
  @UseGuards(AccountRateLimitGuard)
  @AccountRateLimit(CONFIRM_LIMIT)
  @ApiOperation({
    summary: "Confirma o pagamento simulado do próprio pedido",
    description:
      "Pagamento só visual (nada é cobrado, não há dado de cartão): o dono confirma o pedido aguardando pagamento, dentro da validade. O pedido fica pago, a reserva vira baixa no estoque físico e sai a baixa da Geladeira, numa transação. Repetir em pedido já pago responde 200 sem novo efeito (sem baixa, histórico nem e-mail). Em preparo, Saiu para entrega, Entregue e Cancelado respondem 409; vencido, o pedido expira e responde 409. A rota existe só enquanto o pagamento é fictício (ADR-020): com um gateway real, ela deve ser removida.",
  })
  @ApiOkResponse({
    description:
      "Confirmado (formato `confirmacaoDoPagamentoSchema`). `emailEnviado: false` avisa que o e-mail não saiu (adaptador de desenvolvimento); o pedido fica pago do mesmo jeito.",
  })
  @ApiBadRequestResponse({ description: "Id fora do formato." })
  @ApiNotFoundResponse({ description: "Pedido inexistente ou de outro cliente." })
  @ApiConflictResponse({
    description:
      "O pedido não aguarda pagamento nem está pago: em preparo, saiu para entrega, entregue, cancelado ou vencido.",
  })
  async confirm(
    @CurrentUser() user: AuthorizedUser,
    @Param("id", ParseUUIDPipe) id: string,
  ): Promise<ConfirmacaoDoPagamento> {
    const result = await withOrderErrors(() =>
      this.confirmPayment.execute({ orderId: id, actorId: user.id, ownerId: user.id }),
    );
    return confirmacaoDoPagamentoSchema.parse(result);
  }
}
