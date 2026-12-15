import { describe, expect, it } from "vitest";
import manifest from "./manifest";

describe("manifest do site", () => {
  const m = manifest();

  it("tem nome, descrição de portfólio, início e abertura como app", () => {
    expect(m.name).toBe("Leguelé Beer");
    expect(m.short_name).toBe("Leguelé");
    expect(m.description).toMatch(/portfólio/i);
    expect(m.start_url).toBe("/");
    expect(m.display).toBe("standalone");
    expect(m.lang).toBe("pt-BR");
  });

  it("usa as cores do tema escuro do site", () => {
    expect(m.background_color).toBe("#07120b");
    expect(m.theme_color).toBe("#07120b");
  });

  it("aponta o ícone do app (png)", () => {
    expect(m.icons).toEqual([
      expect.objectContaining({ src: "/icon.png", type: "image/png", sizes: "256x256" }),
    ]);
  });
});
