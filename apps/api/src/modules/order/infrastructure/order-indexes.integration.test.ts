import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaService } from "../../../common/prisma/prisma.service.js";

/**
 * Confere pelo plano do Postgres (EXPLAIN, com a varredura sequencial proibida) que as consultas
 * da fila de pedidos do admin têm índice que já entrega a ordem pedida, sem etapa de Sort.
 */
describe("índices da fila de pedidos do admin (banco real)", () => {
  const prisma = new PrismaService();

  beforeAll(() => prisma.$connect());
  afterAll(() => prisma.onModuleDestroy());

  async function plano(consulta: string): Promise<string> {
    return prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe("SET LOCAL enable_seqscan = off");
      const linhas = await tx.$queryRawUnsafe<Record<string, string>[]>(`EXPLAIN ${consulta}`);
      return linhas.map((linha) => Object.values(linha)[0]).join("\n");
    });
  }

  it("a fila filtrada por status, do mais novo ao mais antigo, lê direto do índice (sem Sort)", async () => {
    const texto = await plano(
      "SELECT id FROM orders WHERE status = 'PAID' ORDER BY created_at DESC, id DESC LIMIT 20",
    );

    expect(texto).toContain("Index");
    expect(texto).not.toContain("Sort");
    // Com a tabela quase vazia o plano pode preferir o outro índice; o que importa é que este exista
    // com as colunas na ordem que a consulta pede (o filtro por status entra no índice).
    const [indice] = await prisma.$queryRaw<{ indexdef: string }[]>`
      SELECT indexdef FROM pg_indexes WHERE indexname = 'orders_status_created_at_id_idx'`;
    expect(indice?.indexdef).toContain("(status, created_at DESC, id DESC)");
  });

  it("a fila sem filtro lê direto do índice (sem Sort)", async () => {
    const texto = await plano("SELECT id FROM orders ORDER BY created_at DESC, id DESC LIMIT 20");

    expect(texto).not.toContain("Sort");
    expect(texto).toContain("orders_created_at_id_idx");
  });

  it("os pedidos de um dia (faixa em created_at) usam índice", async () => {
    const texto = await plano(
      "SELECT count(*) FROM orders WHERE created_at >= now() - interval '1 day' AND created_at < now()",
    );

    expect(texto).toContain("orders_created_at_id_idx");
  });
});
