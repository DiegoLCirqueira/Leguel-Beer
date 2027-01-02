import { Controller, Get, Res, UseGuards } from "@nestjs/common";
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
} from "@nestjs/swagger";
import type { ExportacaoDeDados } from "@leguele/shared";
import type { Response } from "express";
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
  @ApiOperation({
    summary: "Baixa a cópia dos dados da própria conta (LGPD)",
    description:
      "JSON versionado (`versao` 2) com a conta, os endereços, a Geladeira e todos os pedidos, só da conta do token. Nunca leva o motivo de cancelamento nem registro interno. 5 por hora por conta.",
  })
  @ApiOkResponse({ description: "Formato `exportacaoDeDadosSchema`, como arquivo para baixar." })
  @ApiNotFoundResponse({ description: "A conta ainda não criou o perfil." })
  @ApiTooManyRequestsResponse({ description: "Mais de 5 cópias na última hora." })
  async read(
    @CurrentUser() user: AuthorizedUser,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ExportacaoDeDados> {
    const copy = await this.exportMyData.execute(user.id);
    // Só depois de ler: um erro (404, 5xx) não pode sair como arquivo para baixar.
    response.setHeader("Content-Disposition", 'attachment; filename="leguele-meus-dados.json"');
    response.setHeader("Cache-Control", "no-store");
    return copy;
  }
}
