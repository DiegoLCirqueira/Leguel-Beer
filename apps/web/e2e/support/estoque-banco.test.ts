import { beforeEach, describe, expect, it, vi } from "vitest";

const psql = vi.hoisted(() => vi.fn());
vi.mock("./psql", () => ({ psql }));

import { guardarEstoque } from "./estoque-banco";

beforeEach(() => psql.mockReset());

describe("guardarEstoque", () => {
  it("lê só o estoque das cervejas pedidas, pelo slug, e nunca o das outras", () => {
    psql.mockReturnValueOnce('[{"slug":"mare-alta","stock":6}]');

    guardarEstoque(["mare-alta"]);

    const sql = String(psql.mock.calls[0]?.[0]);
    expect(sql).toMatch(/from beers/i);
    expect(sql).toContain("'mare-alta'");
    expect(sql).toMatch(/where slug in/i);
  });

  it("restaura só as cervejas guardadas e só para cima: nunca baixa o que outro spec subiu", () => {
    psql.mockReturnValueOnce('[{"slug":"mare-alta","stock":6},{"slug":"umbu-gose","stock":14}]');

    guardarEstoque(["mare-alta", "umbu-gose"])();

    expect(psql).toHaveBeenCalledTimes(2);
    const sql = String(psql.mock.calls[1]?.[0]);
    expect(sql).toMatch(/update beers/i);
    expect(sql).toMatch(/set stock = greatest\(/i);
    expect(sql).toContain('"slug":"mare-alta","stock":6');
    expect(sql).toContain('"slug":"umbu-gose","stock":14');
    expect(sql).toMatch(/where b\.slug = r\.slug/i);
  });

  it("aspas simples nos slugs ou no JSON não quebram o SQL", () => {
    psql.mockReturnValueOnce('[{"slug":"o\'brien","stock":1}]');

    guardarEstoque(["o'brien"])();

    expect(String(psql.mock.calls[0]?.[0])).toContain("o''brien");
    expect(String(psql.mock.calls[1]?.[0])).toContain("o''brien");
  });

  it("sem slugs ou com slug que não existe no banco, avisa em vez de restaurar nada", () => {
    expect(() => guardarEstoque([])).toThrow(/informe/i);

    psql.mockReturnValueOnce("");
    expect(() => guardarEstoque(["nao-existe"])).toThrow(/nao-existe/);
  });
});
