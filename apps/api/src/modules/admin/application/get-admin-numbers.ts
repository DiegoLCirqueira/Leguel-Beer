import type { NumerosDoAdmin } from "@leguele/shared";
import type { AdminNumbersReader } from "../domain/admin-numbers-reader.js";

/** Pedidos em números: contagens por status e as cervejas mais pedidas. */
export class GetAdminNumbers {
  constructor(
    private readonly reader: AdminNumbersReader,
    private readonly now: () => Date,
  ) {}

  async execute(days: number): Promise<NumerosDoAdmin> {
    const numbers = await this.reader.read(this.now(), days);
    return {
      dias: days,
      totalDePedidos: numbers.byStatus.reduce((total, s) => total + s.quantity, 0),
      porStatus: numbers.byStatus.map((s) => ({ status: s.status, quantidade: s.quantity })),
      maisPedidas: numbers.topBeers.map((b) => ({
        cervejaId: b.beerId,
        nome: b.name,
        unidades: b.units,
      })),
    };
  }
}
