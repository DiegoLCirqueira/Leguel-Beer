import { describe, expect, it } from "vitest";
import { dataRecenteDoPedido } from "./data-recente";

// Maceió é UTC-3 o ano todo: 19:31Z = 16:31 em Maceió.
const AGORA = new Date("2026-12-15T22:00:00.000Z");

describe("dataRecenteDoPedido", () => {
  it("pedido de hoje mostra 'Hoje, hh:mm' no fuso de Maceió", () => {
    expect(dataRecenteDoPedido("2026-12-15T19:31:00.000Z", AGORA)).toBe("Hoje, 16:31");
  });

  it("pedido de ontem mostra 'Ontem, hh:mm'", () => {
    expect(dataRecenteDoPedido("2026-12-14T21:14:00.000Z", AGORA)).toBe("Ontem, 18:14");
  });

  it("pedido mais antigo mostra 'dd/mm, hh:mm'", () => {
    expect(dataRecenteDoPedido("2026-11-09T22:14:00.000Z", AGORA)).toBe("09/11, 19:14");
  });

  it("vira o dia pelo fuso da loja, não pelo UTC", () => {
    // 02:30Z de 16/12 ainda é 23:30 de 15/12 em Maceió.
    const depoisDaMeiaNoiteUtc = new Date("2026-12-16T02:30:00.000Z");

    expect(dataRecenteDoPedido("2026-12-16T02:00:00.000Z", depoisDaMeiaNoiteUtc)).toBe(
      "Hoje, 23:00",
    );
  });
});
