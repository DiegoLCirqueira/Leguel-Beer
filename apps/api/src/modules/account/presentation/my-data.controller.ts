import { Controller, Get, Header, UseGuards } from "@nestjs/common";
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
} from "@nestjs/swagger";
import type { ExportacaoDeDados } from "@leguele/shared";
import {
  AccountRateLimit,
  AccountRateLimitGuard,
} from "../../../common/http/account-rate-limit.guard.js";
import { ExportMyData } from "../application/export-my-data.js";
import type { AuthorizedUser } from "../application/authorize-request.js";
import { Authenticated, CurrentUser } from "./access.decorators.js";

/** Pedir a cópia dos dados: 5 por hora por conta (limite em memória, por instância). */
const EXPORT_LIMIT = { group: "me-data-export", limit: 5, windowMs: 3_600_000 };

@ApiTags("perfil")
@Authenticated()
@Controller("me/dados")
export class MyDataController {
  constructor(private readonly exportMyData: ExportMyData) {}

  @Get()
  @UseGuards(AccountRateLimitGuard)
  @AccountRateLimit(EXPORT_LIMIT)
  @Header("Content-Disposition", 'attachment; filename="leguele-meus-dados.json"')
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Baixa a cópia dos dados da própria conta (LGPD)",
    description:
      "JSON versionado (`versao` 1) com a conta, os endereços, a Geladeira e todos os pedidos, só da conta do token. Nunca leva o motivo de cancelamento nem registro interno. 5 por hora por conta.",
  })
  @ApiOkResponse({ description: "Formato `exportacaoDeDadosSchema`, como arquivo para baixar." })
  @ApiNotFoundResponse({ description: "A conta ainda não criou o perfil." })
  @ApiTooManyRequestsResponse({ description: "Mais de 5 cópias na última hora." })
  read(@CurrentUser() user: AuthorizedUser): Promise<ExportacaoDeDados> {
    return this.exportMyData.execute(user.id);
  }
}
