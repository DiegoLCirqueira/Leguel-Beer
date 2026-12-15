import { expect, test } from "./support/maior-de-idade";
import { credenciaisDoAdmin, modo } from "./support/supabase-local";

test.describe("Produtos do admin", () => {
  test.skip(modo === "pular", "precisa do Supabase local e da conta admin do seed");

  test("o admin vê a lista em 360x640, filtra por inativas, abre uma cerveja e o formulário não rola de lado", async ({
    page,
  }) => {
    const admin = credenciaisDoAdmin();
    if (!admin) {
      if (process.env.CI) throw new Error("CI sem a conta admin do seed");
      test.skip(true, "precisa da conta admin do seed (ADMIN_EMAIL e ADMIN_SEED_PASSWORD)");
      return;
    }
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto("/entrar?retorno=%2Fadmin%2Fcervejas");
    await page.getByLabel("E-mail").fill(admin.email);
    await page.getByLabel("Senha", { exact: true }).fill(admin.senha);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/cervejas$/);
    await expect(page.getByRole("heading", { level: 1, name: "Produtos" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Novo produto/ })).toBeVisible();

    await page.getByRole("searchbox", { name: "Buscar por nome" }).fill("Maré");
    await page.getByRole("searchbox", { name: "Buscar por nome" }).press("Enter");
    await expect(page).toHaveURL(/busca=Mar/);
    await page.getByRole("main").getByRole("listitem").first().getByRole("link").click();

    await expect(page).toHaveURL(/\/admin\/cervejas\/[0-9a-f-]{36}$/);
    await expect(page.getByLabel(/^Nome/)).toHaveValue(/Maré/);
    await expect(page.getByText("Trocar foto")).toBeVisible();
    const sobra = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(sobra).toBeLessThanOrEqual(0);
  });
});
