import { describe, expect, it } from "vitest";
import { describeFailure } from "./describe-error.js";

describe("describeFailure (nome e código do erro para o log, em português nos campos)", () => {
  it("Error comum: só o nome", () => {
    expect(describeFailure(new TypeError("falhou para ana@exemplo.com"))).toEqual({
      erro: "TypeError",
    });
  });

  it("código seguro entra", () => {
    expect(describeFailure(Object.assign(new Error("x"), { code: "P2034" }))).toEqual({
      erro: "Error",
      codigo: "P2034",
    });
  });

  it("código ou nome com texto livre vira [omitido]; código que não é texto não entra", () => {
    const erro = Object.assign(new Error("x"), { code: "ana silva" });
    erro.name = "Falha: ana@exemplo.com";
    expect(describeFailure(erro)).toEqual({ erro: "[omitido]", codigo: "[omitido]" });
    expect(describeFailure(Object.assign(new Error("x"), { code: 500 }))).toEqual({
      erro: "Error",
    });
  });

  it("valor lançado que não é Error: só o tipo", () => {
    expect(describeFailure("texto com ana@exemplo.com")).toEqual({ erro: "string" });
    expect(describeFailure(null)).toEqual({ erro: "object" });
  });
});
