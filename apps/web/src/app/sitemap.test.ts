import { afterEach, describe, expect, it, vi } from "vitest";
import robots from "./robots";
import sitemap from "./sitemap";

afterEach(() => vi.unstubAllEnvs());

describe("sitemap.xml", () => {
  it("lista só as páginas públicas, com a origem do SITE_URL", () => {
    vi.stubEnv("SITE_URL", "https://leguele.exemplo.com.br/");

    expect(sitemap().map((p) => p.url)).toEqual([
      "https://leguele.exemplo.com.br/",
      "https://leguele.exemplo.com.br/catalogo",
      "https://leguele.exemplo.com.br/geladeira",
      "https://leguele.exemplo.com.br/entregas",
      "https://leguele.exemplo.com.br/termos",
      "https://leguele.exemplo.com.br/privacidade",
    ]);
  });

  it("não lista nada que o robots.txt fecha (admin, conta, checkout, pedido, acesso)", () => {
    vi.stubEnv("SITE_URL", "https://leguele.exemplo.com.br");
    const regra = [robots().rules].flat()[0] as { disallow: string[] };

    for (const { url } of sitemap()) {
      const caminho = new URL(url).pathname;
      for (const fechado of regra.disallow) {
        expect(caminho === fechado || caminho.startsWith(`${fechado}/`)).toBe(false);
      }
    }
  });

  it("o robots.txt aponta para o sitemap", () => {
    vi.stubEnv("SITE_URL", "https://leguele.exemplo.com.br");

    expect(robots().sitemap).toBe("https://leguele.exemplo.com.br/sitemap.xml");
  });
});
