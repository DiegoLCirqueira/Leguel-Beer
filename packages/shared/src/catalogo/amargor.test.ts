import { describe, expect, it } from "vitest";
import { nivelDeAmargor, rotuloDoAmargor } from "./amargor.js";

describe("nivelDeAmargor", () => {
  it.each([
    [0, "baixo"],
    [25, "baixo"],
    [26, "medio"],
    [45, "medio"],
    [46, "alto"],
    [65, "alto"],
  ] as const)("IBU %i é %s", (ibu, nivel) => {
    expect(nivelDeAmargor(ibu)).toBe(nivel);
  });

  it("sem IBU não há nível", () => {
    expect(nivelDeAmargor(null)).toBeNull();
    expect(nivelDeAmargor(undefined)).toBeNull();
    expect(nivelDeAmargor(Number.NaN)).toBeNull();
  });

  it("o rótulo é Baixo, Médio ou Alto", () => {
    expect(rotuloDoAmargor("baixo")).toBe("Baixo");
    expect(rotuloDoAmargor("medio")).toBe("Médio");
    expect(rotuloDoAmargor("alto")).toBe("Alto");
  });
});
