import { Controller, HttpCode, Param, ParseUUIDPipe, Post } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import { confirmacaoDoPagamentoSchema, type ConfirmacaoDoPagamento } from "@leguele/shared";
import type { AuthorizedUser } from "../../account/application/authorize-request.js";
import { Authenticated, CurrentUser } from "../../account/presentation/access.decorators.js";
import { ConfirmPayment } from "../application/confirm-payment.js";
import { withOrderErrors } from "./order-http-errors.js";

/** O pedido é sempre o da conta do token: pedido de outro cliente responde o mesmo 404 de um id inexistente. */
@ApiTags("pedidos")
@Authenticated()
@Controller("me/pedidos")
export class CustomerPaymentController {
  constructor(private readonly confirmPayment: ConfirmPayment) {}

  @Post(":id/confirmar-pagamento")
  @HttpCode(200)
  @ApiOperation({
    summary: "Confirma o pagamento simulado do próprio pedido",
    description:
      "Pagamento só visual (nada é cobrado, não há dado de cartão): o dono confirma o pedido aguardando pagamento, dentro da validade. O pedido fica pago, a reserva vira baixa no estoque físico e sai a baixa da Geladeira, numa transação. Só a primeira confirmação vale: repetir responde 409 e não baixa de novo. Vencido, o pedido expira e responde 409.",
  })
  @ApiOkResponse({
    description:
      "Confirmado (formato `confirmacaoDoPagamentoSchema`). `emailEnviado: false` avisa que o e-mail não saiu (adaptador de desenvolvimento); o pedido fica pago do mesmo jeito.",
  })
  @ApiBadRequestResponse({ description: "Id fora do formato." })
  @ApiNotFoundResponse({ description: "Pedido inexistente ou de outro cliente." })
  @ApiConflictResponse({
    description:
      "O pedido não aguarda pagamento (já pago, cancelado, vencido ou perdido numa corrida).",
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
