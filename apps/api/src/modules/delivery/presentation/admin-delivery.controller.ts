import { Body, Controller, Get, HttpCode, Post, Put, UseGuards } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from "@nestjs/swagger";
import {
  configuracoesDeEntregaDoAdminSchema,
  configuracoesDeEntregaSchema,
  simulacaoDeFreteSchema,
  simularFreteSchema,
  type ConfiguracoesDeEntregaDoAdmin,
  type SimulacaoDeFrete,
} from "@leguele/shared";
import {
  AccountRateLimit,
  AccountRateLimitGuard,
} from "../../../common/http/account-rate-limit.guard.js";
import { zodDto } from "../../../common/validation/zod-dto.js";
import { Roles } from "../../account/presentation/access.decorators.js";
import {
  GetAdminDeliveryConfig,
  UpdateDeliveryConfig,
} from "../application/admin-delivery-config.js";
import { SimulateShipping } from "../application/simulate-shipping.js";
import { withAddressErrors } from "./address-http-errors.js";

class ConfiguracoesDto extends zodDto(configuracoesDeEntregaSchema) {}
class SimularFreteDto extends zodDto(simularFreteSchema) {}

/** Escrita e simulador chamam o serviço de mapas: 30 por conta por minuto. */
const WRITE_LIMIT = { group: "admin-delivery-write", limit: 30, windowMs: 60_000 };

/** Só o admin: configurações de entrega e simulador de frete. Os logs não guardam endereço. */
@ApiTags("admin-entrega")
@Roles("admin")
@Controller("admin/entrega")
export class AdminDeliveryController {
  constructor(
    private readonly getConfig: GetAdminDeliveryConfig,
    private readonly updateConfig: UpdateDeliveryConfig,
    private readonly simulate: SimulateShipping,
  ) {}

  @Get()
  @ApiOperation({
    summary: "Configurações de entrega salvas",
    description:
      "Taxa base e valor por km em centavos, raio em km, mínimo do frete grátis em centavos e a origem como endereço (`null` enquanto o admin não a editou: o valor inicial do seed só tem coordenadas).",
  })
  @ApiOkResponse({ description: "Formato `configuracoesDeEntregaDoAdminSchema`." })
  get(): Promise<ConfiguracoesDeEntregaDoAdmin> {
    return withAddressErrors(async () =>
      configuracoesDeEntregaDoAdminSchema.parse(await this.getConfig.execute()),
    );
  }

  @Put()
  @HttpCode(200)
  @UseGuards(AccountRateLimitGuard)
  @AccountRateLimit(WRITE_LIMIT)
  @ApiOperation({
    summary: "Salva as configurações de entrega",
    description:
      "Corpo `configuracoesDeEntregaSchema`. A API geocodifica a origem (sempre em Alagoas) e grava valores, endereço e coordenadas juntos. Vale na próxima cotação, sem deploy. Coordenadas no corpo são recusadas.",
  })
  @ApiOkResponse({
    description: "O que ficou salvo (formato `configuracoesDeEntregaDoAdminSchema`).",
  })
  @ApiBadRequestResponse({
    description: "Valor fora das faixas, CEP fora de Alagoas ou campo a mais.",
  })
  @ApiUnprocessableEntityResponse({
    description: "ADDRESS_NOT_LOCATED: os mapas não acharam a origem.",
  })
  @ApiServiceUnavailableResponse({
    description: "MAPS_UNAVAILABLE: os mapas não responderam; nada foi salvo.",
  })
  update(@Body() body: ConfiguracoesDto): Promise<ConfiguracoesDeEntregaDoAdmin> {
    return withAddressErrors(async () =>
      configuracoesDeEntregaDoAdminSchema.parse(await this.updateConfig.execute(body)),
    );
  }

  @Post("simular")
  @HttpCode(200)
  @UseGuards(AccountRateLimitGuard)
  @AccountRateLimit(WRITE_LIMIT)
  @ApiOperation({
    summary: "Simula o frete com as configurações salvas",
    description:
      "Corpo `simularFreteSchema`: destino (a origem como teste ou um endereço) e subtotal em centavos. Responde distância de rota, frete ou grátis e se está na área. Não grava endereço nem distância.",
  })
  @ApiOkResponse({ description: "Formato `simulacaoDeFreteSchema`." })
  @ApiBadRequestResponse({ description: "Corpo inválido." })
  @ApiUnprocessableEntityResponse({
    description: "ADDRESS_NOT_LOCATED: os mapas não acharam o endereço.",
  })
  @ApiServiceUnavailableResponse({ description: "MAPS_UNAVAILABLE: os mapas não responderam." })
  simular(@Body() body: SimularFreteDto): Promise<SimulacaoDeFrete> {
    return withAddressErrors(async () =>
      simulacaoDeFreteSchema.parse(await this.simulate.execute(body)),
    );
  }
}
