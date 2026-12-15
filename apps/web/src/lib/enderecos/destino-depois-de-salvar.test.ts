import { describe, expect, it } from "vitest";
import { destinoDepoisDeSalvar } from "./destino-depois-de-salvar";

describe("destinoDepoisDeSalvar", () => {
  it.each([
    [{ foraDaArea: false, principalFalhou: false }, "/conta/enderecos"],
    [{ foraDaArea: true, principalFalhou: false }, "/conta/enderecos?aviso=fora-da-area"],
    [{ foraDaArea: false, principalFalhou: true }, "/conta/enderecos?aviso=principal-falhou"],
    [
      { foraDaArea: true, principalFalhou: true },
      "/conta/enderecos?aviso=fora-da-area&aviso=principal-falhou",
    ],
  ])("%j vai para %s", (resultado, destino) => {
    expect(destinoDepoisDeSalvar(resultado)).toBe(destino);
  });
});
