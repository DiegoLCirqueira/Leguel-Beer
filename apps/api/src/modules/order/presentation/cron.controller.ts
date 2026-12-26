import { timingSafeEqual } from "node:crypto";
import { Controller, Get, Headers, Inject, UnauthorizedException } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { isProductionEnv } from "../../../common/config/production-env.js";
import {
  PROJECT_KEEP_ALIVE,
  type ProjectKeepAlive,
} from "../../../common/keep-alive/project-keep-alive.js";
import { AppLogger } from "../../../common/logging/app-logger.js";
import { describeFailure } from "../../../common/logging/describe-error.js";
import { Public } from "../../account/presentation/access.decorators.js";
import { ExpireDueOrders } from "../application/expire-due-orders.js";
import { CRON_SECRET } from "../order.tokens.js";

/**
 * Prazo total do keep-alive: o cron responde mesmo que o ping nunca volte. O ping já tem prazo por
 * chamada (3 s); este é a rede de segurança, e a resposta nunca espera mais que isso por ele.
 */
export const KEEP_ALIVE_DEADLINE_MS = 5000;

/** Espera o keep-alive no máximo `KEEP_ALIVE_DEADLINE_MS`; nunca lança e não deixa temporizador aberto. */
async function keepAliveWithinDeadline(keepAlive: ProjectKeepAlive): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, KEEP_ALIVE_DEADLINE_MS);
  });
  try {
    await Promise.race([keepAlive.ping().catch(() => undefined), deadline]);
  } finally {
    clearTimeout(timer);
  }
}

/** Tamanho mínimo recomendado do segredo (documentado no README da API). */
const MIN_SECRET_LENGTH = 32;

function sameSecret(received: string, expected: string): boolean {
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

@ApiTags("cron")
@Public()
@Controller("cron")
export class CronController {
  constructor(
    private readonly expireDueOrders: ExpireDueOrders,
    @Inject(CRON_SECRET) private readonly secret: string,
    private readonly logger: AppLogger,
    @Inject(PROJECT_KEEP_ALIVE) private readonly keepAlive: ProjectKeepAlive,
  ) {
    if (!secret && isProductionEnv(process.env)) {
      logger.warn(
        "CRON_SECRET ausente: o cron de expiração recusa todas as chamadas e os pedidos vencidos só expiram na checagem no uso.",
      );
    } else if (secret && secret.length < MIN_SECRET_LENGTH) {
      logger.warn("CRON_SECRET com menos de 32 caracteres: use um segredo aleatório maior.");
    }
  }

  @Get("expirar-pedidos")
  @ApiOperation({
    summary: "Cancela os pedidos aguardando pagamento vencidos (cron diário da plataforma)",
    description:
      "Exige `Authorization: Bearer <CRON_SECRET>`. Sem o segredo configurado, recusa toda chamada. A checagem no uso é a que vale para a validade de 30 minutos; este cron só limpa o que sobrar.",
  })
  async expire(
    @Headers("authorization") authorization?: string,
  ): Promise<{ expirados: number; falhas: number }> {
    // Rota pública (sem JWT): a chave é o segredo; sem segredo configurado, ninguém entra.
    if (!this.secret || !authorization || !sameSecret(authorization, `Bearer ${this.secret}`)) {
      throw new UnauthorizedException();
    }
    // O keep-alive do Supabase roda junto e nunca derruba o cron: sem ele, o plano Free pausa o projeto.
    const startedAt = Date.now();
    const [{ expired, processed, failures }] = await Promise.all([
      this.expireDueOrders.execute(),
      keepAliveWithinDeadline(this.keepAlive),
    ]);
    for (const { orderId, error } of failures) {
      // Só o id do pedido e o tipo do erro: a mensagem pode carregar dado do cliente.
      this.logger.error("Falha ao expirar pedido", {
        orderId,
        ...describeFailure(error),
      });
    }
    // Só os números: o cron diário precisa deixar rastro mesmo quando nada venceu. `processados` e
    // `duracaoMs` mostram se o lote cabe nos 30 s do maxDuration (ver o runbook).
    this.logger.info("Cron de expiração concluído", {
      expirados: expired,
      falhas: failures.length,
      processados: processed,
      duracaoMs: Date.now() - startedAt,
    });
    return { expirados: expired, falhas: failures.length };
  }
}
