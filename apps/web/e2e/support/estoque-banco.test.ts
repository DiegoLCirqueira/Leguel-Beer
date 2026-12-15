import { beforeEach, describe, expect, it, vi } from "vitest";

const psql = vi.hoisted(() => vi.fn());
vi.mock("./psql", () => ({ psql }));

import { guardarEstoque } from "./estoque-banco";

beforeEach(() => psql.mockReset());

describe("guardarEstoque", () => {
  it("lê o estoque de todas as cervejas e devolve a função que o restaura", () => {
    psql.mockReturnValueOnce('[{"id":"a","stock":6},{"id":"b","stock":0}]');

    const restaurar = guardarEstoque();

    expect(psql).toHaveBeenCalledTimes(1);
    expect(psql.mock.calls[0]?.[0]).toMatch(/select .*json_agg.*from beers/is);
    restaurar();
    expect(psql).toHaveBeenCalledTimes(2);
    const sql = String(psql.mock.calls[1]?.[0]);
    expect(sql).toMatch(/update beers/i);
    expect(sql).toContain('"id":"a","stock":6');
    expect(sql).toContain('"id":"b","stock":0');
  });

  it("restaura só a coluna do estoque, sem tocar no resto da cerveja", () => {
    psql.mockReturnValueOnce('[{"id":"a","stock":6}]');

    guardarEstoque()();

    const sql = String(psql.mock.calls[1]?.[0]);
    expect(sql).toMatch(/set stock = /i);
    expect(sql).not.toMatch(/set .*(name|price|slug)/i);
  });

  it("aspas simples no JSON não quebram o SQL", () => {
    psql.mockReturnValueOnce('[{"id":"o\'brien","stock":1}]');

    guardarEstoque()();

    expect(String(psql.mock.calls[1]?.[0])).toContain("o''brien");
  });

  it("sem cervejas no banco, avisa em vez de restaurar nada", () => {
    psql.mockReturnValueOnce("");

    expect(() => guardarEstoque()).toThrow(/sem cervejas/i);
  });
});
