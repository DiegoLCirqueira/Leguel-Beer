import { Controller, Get } from "@nestjs/common";
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from "@nestjs/swagger";
import { type ConfiguracaoPublicaDeEntrega } from "@leguele/shared";
import { Public } from "../../account/presentation/access.decorators.js";
import { GetPublicDeliveryConfig } from "../application/get-public-delivery-config.js";
import { withAddressErrors } from "./address-http-errors.js";

@ApiTags("entrega")
@Public()
@Controller("entrega")
export class DeliveryConfigController {
  constructor(private readonly config: GetPublicDeliveryConfig) {}

  @Get("configuracao")
  @ApiOperation({
    summary: "Regras de frete da página Entregas",
    description:
      "Pública. Só taxa base, valor por km, raio máximo e mínimo do frete grátis; a origem da cervejaria nunca sai.",
  })
  @ApiOkResponse({ description: "Formato `configuracaoPublicaDeEntregaSchema`." })
  @ApiServiceUnavailableResponse({ description: "DELIVERY_SETTINGS_MISSING." })
  get(): Promise<ConfiguracaoPublicaDeEntrega> {
    return withAddressErrors(() => this.config.execute());
  }
}
