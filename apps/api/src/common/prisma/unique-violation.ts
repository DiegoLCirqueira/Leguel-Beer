/** Erro P2002 do Prisma: violação de restrição de unicidade. Aceita qualquer valor lançado. */
export function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" && error !== null && (error as { code?: unknown }).code === "P2002"
  );
}
