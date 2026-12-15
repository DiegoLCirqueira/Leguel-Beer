import { expect, test } from "./support/maior-de-idade";

test.describe("Metadados do site", () => {
  test("o catálogo tem descrição, Open Graph, Twitter card, canônico e ícones", async ({
    page,
  }) => {
    await page.goto("/catalogo");

    await expect(page).toHaveTitle("Catálogo | Leguelé Beer");
    const meta = (seletor: string) => page.locator(seletor).first().getAttribute("content");
    expect(await meta('meta[name="description"]')).toContain("cervejas artesanais");
    expect(await meta('meta[property="og:title"]')).toBe("Catálogo | Leguelé Beer");
    expect(await meta('meta[property="og:locale"]')).toBe("pt_BR");
    expect(await meta('meta[property="og:image"]')).toMatch(/^http:\/\/localhost:\d+\/icon\.png/);
    expect(await meta('meta[name="twitter:card"]')).toBe("summary");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/catalogo$/);
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", /manifest/);
    expect(await page.locator('link[rel="icon"]').count()).toBeGreaterThan(0);
  });

  test("a cerveja usa o próprio nome e a foto no compartilhamento", async ({ page }) => {
    await page.goto("/catalogo/jaragua-hazy-ipa");

    await expect(page).toHaveTitle("Jaraguá Hazy IPA | Leguelé Beer");
    const og = await page.locator('meta[property="og:image"]').first().getAttribute("content");
    expect(og).toContain("jaragua-hazy-ipa");
  });

  test("manifest, robots e ícone respondem", async ({ request }) => {
    const manifest = await request.get("/manifest.webmanifest");
    expect(manifest.status()).toBe(200);
    expect((await manifest.json()).name).toBe("Leguelé Beer");

    const robots = await request.get("/robots.txt");
    expect(await robots.text()).toContain("Disallow: /admin");

    const icone = await request.get("/icon.png");
    expect(icone.status()).toBe(200);
    expect(icone.headers()["content-type"]).toContain("image/png");
  });
});
