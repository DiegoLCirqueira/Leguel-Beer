import { expect, test } from "./support/maior-de-idade";
import { credenciaisDoAdmin, modo } from "./support/supabase-local";

test.describe("Entrega do admin", () => {
  test.skip(modo === "pular", "precisa do Supabase local e da conta admin do seed");

  test("o admin edita o valor por km, simula o frete e desfaz, em 360x640", async ({ page }) => {
    const admin = credenciaisDoAdmin();
    if (!admin) {
      if (process.env.CI) throw new Error("CI sem a conta admin do seed");
      test.skip(true, "precisa da conta admin do seed (ADMIN_EMAIL e ADMIN_SEED_PASSWORD)");
      return;
    }
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto("/entrar?retorno=%2Fadmin%2Fentrega");
    await page.getByLabel("E-mail").fill(admin.email);
    await page.getByLabel("Senha", { exact: true }).fill(admin.senha);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/entrega$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Configurações de entrega" }),
    ).toBeVisible();
    const sobra = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(sobra).toBeLessThanOrEqual(0);

    // O seed só tem coordenadas: sem origem em endereço, o admin a preenche antes de salvar.
    const cep = page.getByLabel("CEP", { exact: true });
    if ((await cep.inputValue()) === "") {
      await cep.fill("57035000");
      await page.getByLabel("Rua", { exact: true }).fill("Avenida Fernandes Lima");
      await page.getByLabel("Número", { exact: true }).fill("100");
      await page.getByLabel("Bairro", { exact: true }).fill("Farol");
      await page.getByLabel("Cidade", { exact: true }).fill("Maceió");
    }

    const valorPorKm = page.getByLabel("Valor por km (R$)");
    const anterior = await valorPorKm.inputValue();
    await valorPorKm.fill("101,00");
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Informe um valor de R$ 0,00 a R$ 100,00.")).toBeVisible();

    await valorPorKm.fill("2,00");
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Configurações salvas.")).toBeVisible();

    await page.getByLabel("Subtotal (R$)").fill("10,00");
    await page.getByRole("button", { name: "Simular" }).click();
    await expect(page.getByText(/^Frete: /)).toBeVisible();

    // Desfaz o efeito: devolve o valor por km que estava salvo.
    await valorPorKm.fill(anterior);
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Configurações salvas.")).toBeVisible();
  });

  test("quem não entrou não vê a entrega", async ({ page }) => {
    await page.goto("/admin/entrega");
    await expect(
      page.getByRole("heading", { level: 1, name: "Configurações de entrega" }),
    ).toHaveCount(0);
  });
});
