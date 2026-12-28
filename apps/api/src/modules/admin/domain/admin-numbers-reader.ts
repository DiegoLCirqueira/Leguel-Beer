import type { StatusDoPedido } from "@leguele/shared";

export interface AdminNumbers {
  /** Os seis status, na ordem do fluxo. */
  byStatus: { status: StatusDoPedido; quantity: number }[];
}

export interface AdminNumbersReader {
  /** Pedidos criados nos últimos `days` dias de Maceió, contando o de `at`. */
  read(at: Date, days: number): Promise<AdminNumbers>;
}
