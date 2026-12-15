import { describe, expect, it } from "vitest";
import { decodeOrderCursor, encodeOrderCursor } from "./order-cursor.js";

const ID = "0b8f3c1e-5a3d-4f6e-9a7b-1c2d3e4f5a6b";
const raw = (texto: string) => Buffer.from(texto).toString("base64url");

describe("cursor opaco da lista de pedidos", () => {
  it("devolve a posição que foi codificada", () => {
    const cursor = { createdAt: new Date("2026-12-15T12:00:00.000Z"), id: ID };

    expect(decodeOrderCursor(encodeOrderCursor(cursor))).toEqual(cursor);
  });

  it.each([
    ["lixo", "isso-nao-e-cursor"],
    ["sem id", raw("2026-12-15T12:00:00.000Z")],
    ["id que não é UUID", raw("2026-12-15T12:00:00.000Z|abc")],
    ["data inválida", raw(`ontem|${ID}`)],
    ["campo a mais", raw(`2026-12-15T12:00:00.000Z|${ID}|x`)],
    ["data válida mas fora do formato ISO que a API gera", raw(`2026-12-15|${ID}`)],
  ])("recusa %s com null", (_nome, valor) => {
    expect(decodeOrderCursor(valor)).toBeNull();
  });
});
