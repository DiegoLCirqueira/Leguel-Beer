import { describe, expect, it } from "vitest";
import { isUniqueViolation } from "./unique-violation.js";

describe("isUniqueViolation", () => {
  it("reconhece o erro P2002 do Prisma (violação de unicidade)", () => {
    expect(isUniqueViolation(Object.assign(new Error("x"), { code: "P2002" }))).toBe(true);
  });

  it("não confunde com outros códigos do Prisma", () => {
    expect(isUniqueViolation(Object.assign(new Error("x"), { code: "P2025" }))).toBe(false);
    expect(isUniqueViolation(Object.assign(new Error("x"), { code: "P2028" }))).toBe(false);
  });

  it("aceita qualquer valor lançado, sem estourar: texto, nulo, indefinido e objeto sem código", () => {
    for (const valor of ["P2002", null, undefined, 42, {}, new Error("P2002")]) {
      expect(isUniqueViolation(valor)).toBe(false);
    }
  });
});
