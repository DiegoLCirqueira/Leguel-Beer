import type { Locator } from "@playwright/test";
import { expect, test } from "./support/maior-de-idade";
import { criarContaConfirmada, emailUnico, modo } from "./support/supabase-local";

const MINIMO = 44;

/** Altura que responde ao toque: a do elemento ou a do ::after que o estende (absolute), a maior. */
async function alturaDeToque(el: Locator): Promise<number> {
  return el.evaluate((e) => {
    const caixa = e.getBoundingClientRect().height;
    const pseudo = getComputedStyle(e, "::after");
    const estendido = pseudo.position === "absolute" ? Number.parseFloat(pseudo.height) || 0 : 0;
    return Math.max(caixa, estendido);
  });
}

test.describe("Alvos de toque de 44 px (360x640)", () => {
  test.use({ viewport: { width: 360, height: 640 } });

  test("o link de cada card do catálogo responde ao toque no card inteiro", async ({ page }) => {
    await page.goto("/catalogo");

    await expect(page.getByRole("article").first()).toBeVisible();
    const links = page.getByRole("article").getByRole("link");
    expect(await links.count()).toBeGreaterThan(0);
    for (const link of await links.all()) {
      const h = await alturaDeToque(link);
      expect(h, await link.evaluate((e) => e.outerHTML.slice(0, 160))).toBeGreaterThanOrEqual(
        MINIMO,
      );
    }
  });

  test("os links do rodapé (Termos, Privacidade, Entregas) têm 44 px de toque", async ({
    page,
  }) => {
    await page.goto("/termos");

    const links = page.getByRole("navigation", { name: "Páginas legais" }).getByRole("link");
    expect(await links.count()).toBe(3);
    for (const link of await links.all()) {
      expect(await alturaDeToque(link)).toBeGreaterThanOrEqual(MINIMO);
    }
  });

  test("o filtro de status dos pedidos da conta tem 44 px de toque", async ({ page }) => {
    test.skip(modo === "pular", "precisa do Supabase local");
    if (modo === "falhar") throw new Error("CI sem Supabase local para a conta");
    const email = emailUnico("toque");
    await criarContaConfirmada(email, "senha-segura-123");
    await page.goto("/entrar?retorno=%2Fconta%2Fpedidos");
    await page.getByLabel("E-mail").fill(email);
    await page.getByLabel("Senha", { exact: true }).fill("senha-segura-123");
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(page).toHaveURL(/\/conta\/pedidos/);

    const caixa = await page.getByLabel("Filtrar por status").boundingBox();
    expect(caixa?.height ?? 0).toBeGreaterThanOrEqual(MINIMO);
  });
});
