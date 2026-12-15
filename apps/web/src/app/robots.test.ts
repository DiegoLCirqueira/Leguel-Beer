import { describe, expect, it } from "vitest";
import robots from "./robots";

describe("robots.txt", () => {
  it("libera o público e fecha as áreas de conta, admin, checkout e pedido", () => {
    const regra = [robots().rules].flat()[0] as { allow: string; disallow: string[] };

    expect(regra.allow).toBe("/");
    expect(regra.disallow).toEqual(
      expect.arrayContaining([
        "/admin",
        "/conta",
        "/checkout",
        "/pedido",
        "/auth",
        "/entrar",
        "/criar-conta",
        "/recuperar-senha",
        "/nova-senha",
        "/boas-vindas",
        "/maioridade",
      ]),
    );
  });
});
