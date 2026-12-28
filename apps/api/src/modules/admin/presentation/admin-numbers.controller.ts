import { Controller, Get, Query } from "@nestjs/common";
import { ApiBadRequestResponse, ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import {
  consultaDeNumerosSchema,
  numerosDoAdminSchema,
  type NumerosDoAdmin,
} from "@leguele/shared";
import { zodDto } from "../../../common/validation/zod-dto.js";
import { Roles } from "../../account/presentation/access.decorators.js";
import { GetAdminNumbers } from "../application/get-admin-numbers.js";

class ConsultaDeNumerosDto extends zodDto(consultaDeNumerosSchema) {}

@ApiTags("admin")
@Roles("admin")
@Controller("admin/numeros")
export class AdminNumbersController {
  constructor(private readonly numbers: GetAdminNumbers) {}

  @Get()
  @ApiOperation({
    summary: "Pedidos em números",
    description:
      "Só contagens, sem dinheiro: pedidos por status e as 5 cervejas mais pedidas nos últimos 7 (padrão) ou 30 dias de Maceió, contando hoje.",
  })
  @ApiOkResponse({ description: "Formato `numerosDoAdminSchema`." })
  @ApiBadRequestResponse({ description: "`dias` diferente de 7 e 30." })
  async get(@Query() query: ConsultaDeNumerosDto): Promise<NumerosDoAdmin> {
    return numerosDoAdminSchema.parse(await this.numbers.execute(query.dias));
  }
}
