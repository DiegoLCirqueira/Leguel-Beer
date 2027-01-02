import type { PedidoCriado } from "@leguele/shared";
import { CodedHttpError } from "../../../common/errors/coded-http-error.js";
import { POOL_LIMITS, maxConcurrentCreations } from "../../../common/prisma/pool-config.js";
import type { PrismaService } from "../../../common/prisma/prisma.service.js";
import { isUniqueViolation } from "../../../common/prisma/unique-violation.js";
import type { Prisma } from "../../../generated/prisma/client.js";
import type {
  CreateOrderUnit,
  NewOrder,
  OrderCreation,
  StoredResponse,
} from "../domain/create-order-ports.js";
import type { CouponUse } from "../domain/apply-coupon.js";
import { readCouponUse } from "./read-coupon-use.js";

const IDEMPOTENCY_TTL_MS = 24 * 60 * 60_000;
/** Sorteios seguidos do número do pedido antes de desistir (a colisão é de 1 em um milhão). */
const NUMBER_ATTEMPTS = 3;
const TRANSACTION_TIMEOUT_MS = 15_000;
/** Espera por uma conexão do pool para abrir a transação: igual ao prazo de conexão do pool (o padrão do Prisma é 2 s). */
const TRANSACTION_MAX_WAIT_MS = 5_000;
/**
 * Criações simultâneas por instância, a partir do pool (`maxConcurrentCreations`: 1 com o pool de 3).
 * Cada uma ocupa 2 conexões, a da transação e a da leitura da Geladeira/cotação lá dentro, e o resto da
 * API precisa de pelo menos 1. As demais esperam nesta fila, antes de abrir a transação.
 */
const MAX_CONCURRENT_CREATIONS = maxConcurrentCreations(POOL_LIMITS.max);
/**
 * Espera máxima na fila em memória antes de abrir a transação. Com os 5 s de `maxWait` e os 15 s da
 * transação, o pior caso de uma criação fica em 8 + 5 + 15 = 28 s, abaixo dos 30 s do `maxDuration`.
 */
export const ORDER_QUEUE_TIMEOUT_MS = 8_000;
/** Texto vetável pelo Diego (mensagem do 503 ORDER_BUSY; o checkout mostra a mensagem genérica). */
export const ORDER_BUSY_MESSAGE = "Muitos pedidos agora, tente de novo";

const orderBusy = () => new CodedHttpError(503, "ORDER_BUSY", ORDER_BUSY_MESSAGE);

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
    // A vaga passa direto para quem espera há mais tempo, sem soltar e pegar de novo. Quem passa do
    // prazo sai da fila (para `release` não entregar a vaga a quem já desistiu) e recebe 503.
    await new Promise<void>((resolve, reject) => {
      const vaga = () => {
        clearTimeout(timer);
        resolve();
      };
      const timer = setTimeout(() => {
        const posicao = this.waiting.indexOf(vaga);
        if (posicao >= 0) this.waiting.splice(posicao, 1);
        reject(orderBusy());
      }, ORDER_QUEUE_TIMEOUT_MS);
      this.waiting.push(vaga);
    });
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
        // P2028: sem conexão no prazo (maxWait) ou transação expirada; nada foi gravado, o retry com a
        // mesma Idempotency-Key cria o pedido uma vez só.
        if (isTransactionUnavailable(error)) throw orderBusy();
        if (!isOrderNumberCollision(error) || attempt >= NUMBER_ATTEMPTS) throw error;
      }
    }
  }
}

function isTransactionUnavailable(error: unknown): boolean {
  return (
    typeof error === "object" && error !== null && (error as { code?: unknown }).code === "P2028"
  );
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

  /**
   * Trava o perfil antes do cupom e das cervejas, a mesma ordem do cancelamento e da confirmação
   * (perfil primeiro): sem isso, criar e cancelar pedidos da mesma conta dão deadlock, porque o
   * pedido inserido no fim precisa do perfil. Basta `FOR KEY SHARE`, a trava que o insert pediria.
   * Não pode vir antes da revalidação da Geladeira, que trava o perfil em outra conexão.
   */
  private async lockOwner(): Promise<void> {
    await this.tx.$queryRaw`
      SELECT id FROM profiles WHERE id = ${this.ownerId}::uuid FOR KEY SHARE`;
  }

  async lockCoupon(code: string, at: Date): Promise<CouponUse> {
    await this.lockOwner();
    await this.tx.$queryRaw`SELECT id FROM coupons WHERE code = ${code} FOR UPDATE`;
    return readCouponUse(this.tx, this.ownerId, code, at);
  }

  async lockAvailability(beerIds: readonly string[], at: Date): Promise<Map<string, number>> {
    if (beerIds.length === 0) return new Map();
    const ids = [...beerIds];
    await this.lockOwner();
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
        couponCode: order.coupon?.code ?? null,
        discountCents: order.coupon?.discountCents ?? 0,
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
    // O cupom já está travado desde `lockCoupon`.
    if (order.coupon) {
      await this.tx.coupon.update({
        where: { code: order.coupon.code },
        data: { usedCount: { increment: 1 } },
      });
    }
  }
}
