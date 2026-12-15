import { Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from "@nestjs/common";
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
import { ConfirmPayment } from "../application/confirm-payment.js";
import { GetAdminOrder } from "../application/get-admin-order.js";
import { ListAdminOrders } from "../application/list-admin-orders.js";
import { withOrderErrors } from "./order-http-errors.js";

class FilaDePedidosQueryDto extends zodDto(consultaDaListaDePedidosSchema) {}

@ApiTags("admin-pedidos")
@Roles("admin")
@Controller("admin/pedidos")
export class AdminOrderController {
  constructor(
    private readonly confirmPayment: ConfirmPayment,
    private readonly listAdminOrders: ListAdminOrders,
    private readonly getAdminOrder: GetAdminOrder,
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

  @Post(":id/confirmar-pagamento")
  @HttpCode(200)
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
