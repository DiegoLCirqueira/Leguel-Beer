import { describe, expect, it } from "vitest";
import robots from "./robots";

describe("robots.txt", () => {
  it("libera o público e fecha as áreas de conta, admin, checkout e pedido", () => {
    const regra = (Array.isArray(robots().rules) ? robots().rules[0] : robots().rules) as {
      allow: string;
      disallow: string[];
    };

    expect(regra.allow).toBe("/");
    expect(regra.disallow).toEqual(
      expect.arrayContaining(["/admin", "/conta", "/checkout", "/pedido", "/auth"]),
    );
  });
});
