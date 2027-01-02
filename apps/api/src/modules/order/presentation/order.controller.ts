import { Body, Controller, Headers, HttpCode, Post, UseGuards } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiHeader,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from "@nestjs/swagger";
import {
  chaveDeIdempotenciaSchema,
  criarPedidoRequestSchema,
  pedidoCriadoSchema,
  type PedidoCriado,
} from "@leguele/shared";
import { ValidationError } from "../../../common/errors/validation-error.js";
import {
  AccountRateLimit,
  AccountRateLimitGuard,
} from "../../../common/http/account-rate-limit.guard.js";
import { zodDto } from "../../../common/validation/zod-dto.js";
import type { AuthorizedUser } from "../../account/application/authorize-request.js";
import { Authenticated, CurrentUser } from "../../account/presentation/access.decorators.js";
import { CreateOrder } from "../application/create-order.js";
import { withOrderErrors } from "./order-http-errors.js";

class CriarPedidoDto extends zodDto(criarPedidoRequestSchema) {}

/** Criar pedido gasta estoque e reserva: 10 por conta por minuto. */
const CREATE_LIMIT = { group: "order-create", limit: 10, windowMs: 60_000 };

/** Os pedidos são sempre os do dono do token: a rota não recebe id de cliente. */
@ApiTags("pedidos")
@Authenticated()
@Controller("me/pedidos")
export class OrderController {
  constructor(private readonly createOrder: CreateOrder) {}

  @Post()
  @HttpCode(201)
  @UseGuards(AccountRateLimitGuard)
  @AccountRateLimit(CREATE_LIMIT)
  @ApiOperation({
    summary: "Cria o pedido da Geladeira da conta",
    description:
      "Exige o cabeçalho `Idempotency-Key` (16 a 128 letras, números, `_` ou `-`). Itens, preços e frete vêm da Geladeira revalidada pela API; o corpo traz só `modo` (`entrega` ou `retirada`; ausente vale entrega), `enderecoId` (obrigatório na entrega; na retirada é ignorado e o frete é zero), `pagamento` (`pix`, `boleto` ou `cartao` com `parcelas` de 1 a 12; só rótulo, nada é cobrado) e `totalVistoCentavos`, o total que o cliente viu. A mesma chave com o mesmo corpo repete a resposta; com outro corpo responde 422 `IDEMPOTENCY_KEY_REUSED`. Limite de 10 criações por conta por minuto (429).",
  })
  @ApiHeader({ name: "Idempotency-Key", required: true })
  @ApiCreatedResponse({ description: "Pedido criado (formato `pedidoCriadoSchema`)." })
  @ApiBadRequestResponse({ description: "Corpo ou cabeçalho fora do contrato." })
  @ApiConflictResponse({
    description: "PENDING_ORDER, TOTAL_CHANGED, OUT_OF_STOCK ou COUPON_REJECTED (com `motivo`).",
  })
  @ApiUnprocessableEntityResponse({
    description:
      "UNDERAGE, BIRTH_DATE_REQUIRED, ADDRESS_REQUIRED (entrega sem `enderecoId`), OUT_OF_DELIVERY_AREA, EMPTY_FRIDGE ou IDEMPOTENCY_KEY_REUSED.",
  })
  @ApiServiceUnavailableResponse({
    description:
      "Só na entrega, sem calcular o frete: MAPS_UNAVAILABLE (mapas fora do ar) ou DELIVERY_SETTINGS_MISSING (sem as configurações de entrega). Nada é criado.",
  })
  async create(
    @CurrentUser() user: AuthorizedUser,
    @Headers("idempotency-key") rawKey: string | undefined,
    @Body() body: CriarPedidoDto,
  ): Promise<PedidoCriado> {
    const key = chaveDeIdempotenciaSchema.safeParse(rawKey);
    if (!key.success) {
      throw new ValidationError([
        {
          field: "Idempotency-Key",
          message: "Informe o cabeçalho Idempotency-Key com 16 a 128 letras, números, _ ou -.",
        },
      ]);
    }
    const result = await withOrderErrors(() =>
      this.createOrder.execute({ ownerId: user.id, key: key.data, request: body }),
    );
    return pedidoCriadoSchema.parse(result.body);
  }
}
