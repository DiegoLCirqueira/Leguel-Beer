import { expect, test } from "./support/maior-de-idade";

test.describe("404 do site", () => {
  test("rota que não existe mostra a página do site, com status 404 e saída para o início, em 360x640", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 640 });

    const resposta = await page.goto("/uma-rota-que-nao-existe");

    expect(resposta?.status()).toBe(404);
    await expect(page).toHaveTitle("Página não encontrada | Leguelé Beer");
    await expect(
      page.getByRole("heading", { level: 1, name: "Página não encontrada" }),
    ).toBeVisible();
    const sobra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(sobra).toBeLessThanOrEqual(0);

    // O link aponta para "/". O destino final não é "/": a raiz manda quem ainda não tem sessão para
    // /boas-vindas (resolveHomeRoute), então esperar a URL "/" só passava se o teste a amostrasse na corrida.
    const voltar = page.getByRole("link", { name: "Voltar ao início" });
    await expect(voltar).toHaveAttribute("href", "/");
    await voltar.click();
    await expect(page).toHaveURL(/\/(boas-vindas)?$/);
  });
});
