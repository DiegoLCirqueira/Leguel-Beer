import { expect, test } from "./support/maior-de-idade";
import { credenciaisDoAdmin, modo } from "./support/supabase-local";

test.describe("Estoque do admin", () => {
  test.skip(modo === "pular", "precisa do Supabase local e da conta admin do seed");

  test("o admin vê o estoque em 360x640, registra uma entrada e ela aparece no histórico", async ({
    page,
  }) => {
    const admin = credenciaisDoAdmin();
    if (!admin) {
      if (process.env.CI) throw new Error("CI sem a conta admin do seed");
      test.skip(true, "precisa da conta admin do seed (ADMIN_EMAIL e ADMIN_SEED_PASSWORD)");
      return;
    }
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto("/entrar?retorno=%2Fadmin%2Festoque");
    await page.getByLabel("E-mail").fill(admin.email);
    await page.getByLabel("Senha", { exact: true }).fill(admin.senha);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/estoque$/);
    await expect(page.getByRole("heading", { level: 1, name: "Estoque" })).toBeVisible();
    const sobra = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(sobra).toBeLessThanOrEqual(0);

    // Uma cerveja que nenhum outro spec espera esgotada ou com estoque baixo; o efeito é desfeito no fim.
    await page
      .getByRole("listitem")
      .filter({ hasText: "Ponta Verde Pilsen" })
      .getByRole("link", { name: /Ajustar e histórico/ })
      .click();
    await expect(page).toHaveURL(/\/admin\/estoque\/[0-9a-f-]{36}$/);
    await page.locator("#tipo-do-ajuste").selectOption("entrada");
    await page.getByLabel("Quantidade").fill("1");
    await page.getByLabel(/Motivo/).fill("Teste E2E");
    await page.getByRole("button", { name: "Registrar ajuste" }).click();
    await expect(page.getByText("Teste E2E").first()).toBeVisible();

    await page.locator("#tipo-do-ajuste").selectOption("perda");
    await page.getByLabel("Quantidade").fill("1");
    await page.getByLabel(/Motivo/).fill("Desfaz o Teste E2E");
    await page.getByRole("button", { name: "Registrar ajuste" }).click();
    await expect(page.getByText("Desfaz o Teste E2E").first()).toBeVisible();
  });

  test("quem não entrou não vê o estoque", async ({ page }) => {
    await page.goto("/admin/estoque");

    await expect(page.getByRole("heading", { level: 1, name: "Estoque" })).toHaveCount(0);
  });
});
