import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import {
  categoriaDoAdminSchema,
  criarCategoriaSchema,
  editarCategoriaSchema,
  type CategoriaDoAdmin,
  type ListaDeCategoriasDoAdmin,
} from "@leguele/shared";
import { CodedHttpError } from "../../../common/errors/coded-http-error.js";
import { NotFoundError } from "../../../common/errors/not-found-error.js";
import {
  AccountRateLimit,
  AccountRateLimitGuard,
} from "../../../common/http/account-rate-limit.guard.js";
import { zodDto } from "../../../common/validation/zod-dto.js";
import { Roles } from "../../account/presentation/access.decorators.js";
import { ADMIN_CATEGORY_REPOSITORY } from "../catalog.tokens.js";
import {
  CategoryHasBeersError,
  CategoryNameTakenError,
  type AdminCategory,
  type AdminCategoryRepository,
} from "../domain/admin-category.js";

class CriarCategoriaDto extends zodDto(criarCategoriaSchema) {}
class EditarCategoriaDto extends zodDto(editarCategoriaSchema) {}

/** Cadastrar, editar e apagar categoria: 30 por conta por minuto, juntos. */
const WRITE_LIMIT = { group: "admin-category-write", limit: 30, windowMs: 60_000 };

function toResponse(category: AdminCategory): CategoriaDoAdmin {
  return categoriaDoAdminSchema.parse({
    id: category.id,
    slug: category.slug,
    nome: category.name,
    ordem: category.order,
    totalDeCervejas: category.beerCount,
    cervejasAtivas: category.activeBeerCount,
  });
}

/** Traduz os erros do cadastro de categorias para status e códigos; as mensagens são as do admin. */
async function withCategoryErrors<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof CategoryNameTakenError) {
      throw new CodedHttpError(409, "CATEGORY_NAME_TAKEN", error.message);
    }
    if (error instanceof CategoryHasBeersError) {
      throw new CodedHttpError(409, "CATEGORY_HAS_BEERS", error.message);
    }
    throw error;
  }
}

@ApiTags("admin-categorias")
@Roles("admin")
@Controller("admin/categorias")
export class AdminCategoryController {
  constructor(
    @Inject(ADMIN_CATEGORY_REPOSITORY) private readonly categories: AdminCategoryRepository,
  ) {}

  @Get()
  @ApiOperation({ summary: "Lista as categorias por ordem, com as contagens de cervejas" })
  @ApiOkResponse({ description: "Formato `listaDeCategoriasDoAdminSchema`." })
  async list(): Promise<ListaDeCategoriasDoAdmin> {
    return { categorias: (await this.categories.list()).map(toResponse) };
  }

  @Post()
  @UseGuards(AccountRateLimitGuard)
  @AccountRateLimit(WRITE_LIMIT)
  @ApiOperation({
    summary: "Cria a categoria",
    description:
      "O slug nasce do nome (sem acento, com hífen; `-2` se ocupado) e nunca muda. Sem `ordem`, entra depois da última.",
  })
  @ApiCreatedResponse({ description: "A categoria criada (`categoriaDoAdminSchema`)." })
  @ApiBadRequestResponse({ description: "Corpo inválido." })
  @ApiConflictResponse({ description: "CATEGORY_NAME_TAKEN." })
  async create(@Body() body: CriarCategoriaDto): Promise<CategoriaDoAdmin> {
    return toResponse(await withCategoryErrors(() => this.categories.create(body)));
  }

  @Patch(":id")
  @UseGuards(AccountRateLimitGuard)
  @AccountRateLimit(WRITE_LIMIT)
  @ApiOperation({
    summary: "Edita o nome e a ordem da categoria",
    description: "O slug não muda: o catálogo público filtra por ele.",
  })
  @ApiOkResponse({ description: "A categoria editada (`categoriaDoAdminSchema`)." })
  @ApiBadRequestResponse({ description: "Corpo inválido ou vazio." })
  @ApiNotFoundResponse({ description: "Categoria inexistente." })
  @ApiConflictResponse({ description: "CATEGORY_NAME_TAKEN." })
  async update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: EditarCategoriaDto,
  ): Promise<CategoriaDoAdmin> {
    const category = await withCategoryErrors(() => this.categories.update(id, body));
    if (!category) throw new NotFoundError();
    return toResponse(category);
  }

  @Delete(":id")
  @HttpCode(204)
  @UseGuards(AccountRateLimitGuard)
  @AccountRateLimit(WRITE_LIMIT)
  @ApiOperation({
    summary: "Apaga a categoria sem cervejas",
    description:
      "Com cervejas, ativas ou inativas, responde 409 CATEGORY_HAS_BEERS e não apaga nada.",
  })
  @ApiNoContentResponse({ description: "Apagada." })
  @ApiNotFoundResponse({ description: "Categoria inexistente." })
  @ApiConflictResponse({ description: "CATEGORY_HAS_BEERS." })
  async remove(@Param("id", ParseUUIDPipe) id: string): Promise<void> {
    const removed = await withCategoryErrors(() => this.categories.remove(id));
    if (!removed) throw new NotFoundError();
  }
}
