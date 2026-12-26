import type { PedidoCriado } from "@leguele/shared";
import { POOL_LIMITS } from "../../../common/prisma/pool-config.js";
import type { PrismaService } from "../../../common/prisma/prisma.service.js";
import { isUniqueViolation } from "../../../common/prisma/unique-violation.js";
import type { Prisma } from "../../../generated/prisma/client.js";
import type {
  CreateOrderUnit,
  NewOrder,
  OrderCreation,
  StoredResponse,
} from "../domain/create-order-ports.js";

const IDEMPOTENCY_TTL_MS = 24 * 60 * 60_000;
/** Sorteios seguidos do número do pedido antes de desistir (a colisão é de 1 em um milhão). */
const NUMBER_ATTEMPTS = 3;
const TRANSACTION_TIMEOUT_MS = 15_000;
/** Espera por uma conexão do pool para abrir a transação: igual ao prazo de conexão do pool (o padrão do Prisma é 2 s). */
const TRANSACTION_MAX_WAIT_MS = 5_000;
/**
 * Criações simultâneas por instância. Cada uma segura uma conexão na transação e, lá dentro, a Geladeira
 * e a cotação leem pelo pool em OUTRA conexão: precisa de 2 por criação. Para o pool nunca ficar todo
 * preso por transações que esperam a segunda conexão (travada até o prazo do pool), as criações são
 * no máximo `max - 1` (2 com o pool de 3), e sobra sempre uma conexão para a leitura de quem já está
 * dentro. As demais esperam nesta fila, antes de abrir a transação, e o resto da API ainda tem conexão.
 */
const MAX_CONCURRENT_CREATIONS = POOL_LIMITS.max - 1;

/**
 * Criação do pedido numa transação do Postgres, serializada por cliente com uma trava consultiva
 * (`pg_advisory_xact_lock`) tomada antes de qualquer leitura: duas criações do mesmo cliente passam
 * uma de cada vez, mesmo com chaves de idempotência diferentes, e a conferência do pedido pendente e
 * a criação nunca se cruzam. Clientes diferentes não esperam um pelo outro, só pelas cervejas.
 */
export class PrismaOrderCreation implements OrderCreation {
  private active = 0;
  private readonly waiting: (() => void)[] = [];

  constructor(
    private readonly prisma: PrismaService,
    private readonly maxConcurrent: number = MAX_CONCURRENT_CREATIONS,
  ) {}

  async run<T>(ownerId: string, work: (unit: CreateOrderUnit) => Promise<T>): Promise<T> {
    await this.acquire();
    try {
      return await this.runInTransaction(ownerId, work);
    } finally {
      this.release();
    }
  }

  private async acquire(): Promise<void> {
    if (this.active < this.maxConcurrent) {
      this.active += 1;
      return;
    }
    // A vaga passa direto para quem espera há mais tempo, sem soltar e pegar de novo.
    await new Promise<void>((resolve) => this.waiting.push(resolve));
  }

  private release(): void {
    const next = this.waiting.shift();
    if (next) next();
    else this.active -= 1;
  }

  private async runInTransaction<T>(
    ownerId: string,
    work: (unit: CreateOrderUnit) => Promise<T>,
  ): Promise<T> {
    for (let attempt = 1; ; attempt++) {
      try {
        return await this.prisma.$transaction(
          async (tx) => {
            await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${ownerId}, 0))`;
            return work(new PrismaCreateOrderUnit(tx, ownerId));
          },
          { timeout: TRANSACTION_TIMEOUT_MS, maxWait: TRANSACTION_MAX_WAIT_MS },
        );
      } catch (error) {
        // Número "#LB" sorteado igual ao de outro pedido: a transação inteira caiu, sorteia de novo.
        if (!isOrderNumberCollision(error) || attempt >= NUMBER_ATTEMPTS) throw error;
      }
    }
  }
}

function isOrderNumberCollision(error: unknown): boolean {
  const { meta, message } = error as { meta?: unknown; message?: string };
  // Com o adaptador do `pg`, o nome da restrição vem no meta ou só na mensagem, conforme a versão.
  return (
    isUniqueViolation(error) &&
    `${JSON.stringify(meta ?? "")} ${message ?? ""}`.includes("orders_number_key")
  );
}

class PrismaCreateOrderUnit implements CreateOrderUnit {
  constructor(
    private readonly tx: Prisma.TransactionClient,
    private readonly ownerId: string,
  ) {}

  async findStoredResponse(key: string, at: Date): Promise<StoredResponse | null> {
    const row = await this.tx.idempotencyKey.findFirst({
      where: { profileId: this.ownerId, key, expiresAt: { gt: at } },
    });
    if (!row) return null;
    return {
      requestHash: row.requestHash,
      body: row.responseBody as PedidoCriado,
    };
  }

  async findPendingOrderId(at: Date): Promise<string | null> {
    const row = await this.tx.order.findFirst({
      where: { profileId: this.ownerId, status: "AWAITING_PAYMENT", expiresAt: { gt: at } },
      select: { id: true },
    });
    return row?.id ?? null;
  }

  async lockAvailability(beerIds: readonly string[], at: Date): Promise<Map<string, number>> {
    if (beerIds.length === 0) return new Map();
    const ids = [...beerIds];
    // Trava as linhas das cervejas em ordem fixa (pelo id): pedidos que pedem as mesmas cervejas em
    // ordens diferentes nunca esperam um pelo outro em ciclo.
    const stocks = await this.tx.$queryRaw<{ id: string; stock: number }[]>`
      SELECT id::text AS id, stock FROM beers
      WHERE id = ANY(${ids}::uuid[])
      ORDER BY id
      FOR UPDATE`;
    const reserved = await this.tx.stockReservation.groupBy({
      by: ["beerId"],
      where: {
        beerId: { in: ids },
        releasedAt: null,
        consumedAt: null,
        expiresAt: { gt: at },
      },
      _sum: { quantity: true },
    });
    const reservedByBeer = new Map(reserved.map((sum) => [sum.beerId, sum._sum.quantity ?? 0]));
    return new Map(
      stocks.map(({ id, stock }) => [id, Math.max(0, stock - (reservedByBeer.get(id) ?? 0))]),
    );
  }

  async insert(
    order: NewOrder,
    idempotency: { key: string; hash: string; response: PedidoCriado },
  ): Promise<void> {
    // A chave vencida (24 h) já não vale, mas a restrição única (cliente, chave) continua: a linha velha
    // sai na mesma transação, para a chave poder ser usada de novo sem erro.
    await this.tx.idempotencyKey.deleteMany({
      where: {
        profileId: order.ownerId,
        key: idempotency.key,
        expiresAt: { lte: order.createdAt },
      },
    });
    const card = order.payment.tipo === "cartao" ? order.payment : null;
    await this.tx.order.create({
      data: {
        id: order.id,
        number: order.number,
        profileId: order.ownerId,
        status: "AWAITING_PAYMENT",
        paymentMethod: card ? "CARD" : order.payment.tipo === "boleto" ? "BOLETO" : "PIX",
        deliveryMode: order.mode === "retirada" ? "PICKUP" : "DELIVERY",
        installments: card?.parcelas ?? null,
        subtotalCents: order.subtotalCents,
        shippingCents: order.shippingCents,
        totalCents: order.totalCents,
        expiresAt: order.expiresAt,
        customerName: order.customer.nome,
        customerPhone: order.customer.telefone,
        shipZip: order.shipTo?.zip ?? null,
        shipStreet: order.shipTo?.street ?? null,
        shipNumber: order.shipTo?.number ?? null,
        shipComplement: order.shipTo?.complement ?? null,
        shipDistrict: order.shipTo?.district ?? null,
        shipCity: order.shipTo?.city ?? null,
        shipState: order.shipTo?.state ?? null,
        createdAt: order.createdAt,
        items: {
          create: order.lines.map((line) => ({
            beerId: line.beerId,
            name: line.name,
            unitPriceCents: line.priceCents,
            quantity: line.quantity,
          })),
        },
        reservations: {
          create: order.lines.map((line) => ({
            beerId: line.beerId,
            quantity: line.quantity,
            expiresAt: order.expiresAt,
          })),
        },
        pendingDeductions: {
          create: order.lines.map((line) => ({ beerId: line.beerId, quantity: line.quantity })),
        },
        statusHistory: {
          create: { fromStatus: null, toStatus: "AWAITING_PAYMENT", createdAt: order.createdAt },
        },
        idempotencyKey: {
          create: {
            profileId: order.ownerId,
            key: idempotency.key,
            requestHash: idempotency.hash,
            responseStatus: 201,
            responseBody: idempotency.response,
            createdAt: order.createdAt,
            expiresAt: new Date(order.createdAt.getTime() + IDEMPOTENCY_TTL_MS),
          },
        },
      },
    });
  }
}
