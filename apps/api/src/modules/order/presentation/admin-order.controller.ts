import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiOkResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import {
  confirmacaoDoPagamentoSchema,
  cancelarPedidoSchema,
  consultaDaListaDePedidosSchema,
  filaDePedidosDoAdminSchema,
  pedidoDoAdminSchema,
  type ConfirmacaoDoPagamento,
  type FilaDePedidosDoAdmin,
  type PedidoDoAdmin,
} from "@leguele/shared";
import { zodDto } from "../../../common/validation/zod-dto.js";
import type { AuthorizedUser } from "../../account/application/authorize-request.js";
import { CurrentUser, Roles } from "../../account/presentation/access.decorators.js";
import {
  AccountRateLimit,
  AccountRateLimitGuard,
} from "../../../common/http/account-rate-limit.guard.js";
import type { AdminAdvance } from "../domain/order-status-machine.js";
import { ConfirmPayment } from "../application/confirm-payment.js";
import { AdvanceOrder } from "../application/advance-order.js";
import { CancelOrder } from "../application/cancel-order.js";
import { GetAdminOrder } from "../application/get-admin-order.js";
import { ListAdminOrders } from "../application/list-admin-orders.js";
import { withOrderErrors } from "./order-http-errors.js";

class FilaDePedidosQueryDto extends zodDto(consultaDaListaDePedidosSchema) {}
class CancelarPedidoDto extends zodDto(cancelarPedidoSchema) {}

/** Ações de escrita do admin: 30 por conta por minuto, o bastante para a operação e contra rajada. */
const WRITE_LIMIT = { group: "admin-order-write", limit: 30, windowMs: 60_000 };

@ApiTags("admin-pedidos")
@Roles("admin")
@Controller("admin/pedidos")
export class AdminOrderController {
  constructor(
    private readonly confirmPayment: ConfirmPayment,
    private readonly listAdminOrders: ListAdminOrders,
    private readonly getAdminOrder: GetAdminOrder,
    private readonly advanceOrder: AdvanceOrder,
    private readonly cancelOrder: CancelOrder,
  ) {}

  @Get()
  @ApiOperation({
    summary: "Fila de pedidos de todos os clientes",
    description:
      "Do mais recente ao mais antigo, 20 por página, com `status` opcional (um dos seis; fora disso 400) e `cursor` opaco (`proximoCursor` da página anterior; inventado 400). Cada linha traz só id, número, status, data, total e bairro: nunca nome, telefone nem endereço completo.",
  })
  @ApiOkResponse({ description: "Página da fila (formato `filaDePedidosDoAdminSchema`)." })
  async list(@Query() query: FilaDePedidosQueryDto): Promise<FilaDePedidosDoAdmin> {
    const page = await this.listAdminOrders.execute({
      cursor: query.cursor,
      ...(query.status ? { status: query.status } : {}),
      limit: query.limite,
    });
    return filaDePedidosDoAdminSchema.parse(page);
  }

  @Get(":id")
  @ApiOperation({
    summary: "Detalhe de um pedido de qualquer cliente",
    description:
      "Itens e valores como gravados na compra, forma de pagamento, histórico de status, o cliente mínimo (nome e telefone), o endereço completo guardado no pedido (ausente na retirada) e o motivo do cancelamento, que só o admin vê.",
  })
  @ApiOkResponse({ description: "O pedido (formato `pedidoDoAdminSchema`)." })
  @ApiBadRequestResponse({ description: "Id fora do formato." })
  @ApiNotFoundResponse({ description: "Pedido inexistente." })
  async get(@Param("id", ParseUUIDPipe) id: string): Promise<PedidoDoAdmin> {
    return pedidoDoAdminSchema.parse(await this.getAdminOrder.execute(id));
  }

  @Post(":id/iniciar-preparo")
  @HttpCode(200)
  @UseGuards(AccountRateLimitGuard)
  @AccountRateLimit(WRITE_LIMIT)
  @ApiOperation({
    summary: "Pago → Em preparo",
    description: "Só de pago. Grava quem, quando e o status anterior no histórico do pedido.",
  })
  @ApiOkResponse({ description: "O pedido atualizado (formato `pedidoDoAdminSchema`)." })
  @ApiBadRequestResponse({ description: "Id fora do formato." })
  @ApiNotFoundResponse({ description: "Pedido inexistente." })
  @ApiConflictResponse({
    description: "ORDER_STATUS_CONFLICT: o pedido não está pago ou outro toque venceu a corrida.",
  })
  startPreparing(
    @CurrentUser() user: AuthorizedUser,
    @Param("id", ParseUUIDPipe) id: string,
  ): Promise<PedidoDoAdmin> {
    return this.advance(user, id, "iniciar-preparo");
  }

  @Post(":id/saiu-para-entrega")
  @HttpCode(200)
  @UseGuards(AccountRateLimitGuard)
  @AccountRateLimit(WRITE_LIMIT)
  @ApiOperation({ summary: "Em preparo → Saiu para entrega", description: "Só de em preparo." })
  @ApiOkResponse({ description: "O pedido atualizado (formato `pedidoDoAdminSchema`)." })
  @ApiBadRequestResponse({ description: "Id fora do formato." })
  @ApiNotFoundResponse({ description: "Pedido inexistente." })
  @ApiConflictResponse({ description: "ORDER_STATUS_CONFLICT: o pedido não está em preparo." })
  dispatch(
    @CurrentUser() user: AuthorizedUser,
    @Param("id", ParseUUIDPipe) id: string,
  ): Promise<PedidoDoAdmin> {
    return this.advance(user, id, "saiu-para-entrega");
  }

  @Post(":id/marcar-como-entregue")
  @HttpCode(200)
  @UseGuards(AccountRateLimitGuard)
  @AccountRateLimit(WRITE_LIMIT)
  @ApiOperation({
    summary: "Saiu para entrega → Entregue",
    description: "Só de saiu para entrega.",
  })
  @ApiOkResponse({ description: "O pedido atualizado (formato `pedidoDoAdminSchema`)." })
  @ApiBadRequestResponse({ description: "Id fora do formato." })
  @ApiNotFoundResponse({ description: "Pedido inexistente." })
  @ApiConflictResponse({
    description: "ORDER_STATUS_CONFLICT: o pedido não saiu para entrega.",
  })
  markDelivered(
    @CurrentUser() user: AuthorizedUser,
    @Param("id", ParseUUIDPipe) id: string,
  ): Promise<PedidoDoAdmin> {
    return this.advance(user, id, "marcar-como-entregue");
  }

  @Post(":id/cancelar")
  @HttpCode(200)
  @UseGuards(AccountRateLimitGuard)
  @AccountRateLimit(WRITE_LIMIT)
  @ApiOperation({
    summary: "Cancela o pedido com motivo",
    description:
      "Corpo `{ motivo }` (1 a 120 caracteres, sem espaços nas pontas). Só de aguardando pagamento, pago e em preparo. Em aguardando libera a reserva e descarta as baixas pendentes da Geladeira (sem movimento de estoque); em pago e em preparo devolve o físico e grava o movimento de cancelamento. O motivo é interno: só o admin o vê. Sem reembolso: o pagamento é simulado.",
  })
  @ApiOkResponse({ description: "O pedido cancelado (formato `pedidoDoAdminSchema`)." })
  @ApiBadRequestResponse({ description: "Id fora do formato ou motivo ausente, vazio ou longo." })
  @ApiNotFoundResponse({ description: "Pedido inexistente." })
  @ApiConflictResponse({
    description:
      "ORDER_STATUS_CONFLICT: saiu para entrega, entregue, já cancelado ou perdido numa corrida.",
  })
  async cancel(
    @CurrentUser() user: AuthorizedUser,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: CancelarPedidoDto,
  ): Promise<PedidoDoAdmin> {
    const order = await withOrderErrors(() =>
      this.cancelOrder.execute({ orderId: id, reason: body.motivo, actorId: user.id }),
    );
    return pedidoDoAdminSchema.parse(order);
  }

  private async advance(
    user: AuthorizedUser,
    id: string,
    action: AdminAdvance,
  ): Promise<PedidoDoAdmin> {
    const order = await withOrderErrors(() =>
      this.advanceOrder.execute({ orderId: id, action, actorId: user.id }),
    );
    return pedidoDoAdminSchema.parse(order);
  }

  @Post(":id/confirmar-pagamento")
  @HttpCode(200)
  @UseGuards(AccountRateLimitGuard)
  @AccountRateLimit(WRITE_LIMIT)
  @ApiOperation({
    summary: "Confirma o pagamento de um pedido aguardando pagamento",
    description:
      "O pagamento é só visual: o admin confirma, dentro da validade. O pedido fica pago, a reserva vira baixa no estoque físico e sai a baixa da Geladeira, tudo numa transação. Vencido, o pedido expira e a resposta é 409.",
  })
  @ApiOkResponse({
    description:
      "Pagamento confirmado (formato `confirmacaoDoPagamentoSchema`). `emailEnviado: false` avisa que o e-mail ao cliente não saiu; o pedido fica pago do mesmo jeito.",
  })
  @ApiBadRequestResponse({ description: "Id fora do formato." })
  @ApiNotFoundResponse({ description: "Pedido inexistente." })
  @ApiConflictResponse({
    description:
      "O pedido não aguarda pagamento (já pago, cancelado, vencido ou perdido numa corrida).",
  })
  async confirm(
    @CurrentUser() user: AuthorizedUser,
    @Param("id", ParseUUIDPipe) id: string,
  ): Promise<ConfirmacaoDoPagamento> {
    const result = await withOrderErrors(() =>
      this.confirmPayment.execute({ orderId: id, actorId: user.id }),
    );
    return confirmacaoDoPagamentoSchema.parse(result);
  }
}
