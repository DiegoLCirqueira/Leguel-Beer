import { inserirEndereco } from "./support/enderecos-banco";
import { expect, test } from "./support/maior-de-idade";
import { criarContaConfirmada, emailUnico, modo } from "./support/supabase-local";

test.describe("Editar endereço", () => {
  test.skip(modo === "pular", "precisa do Supabase local");
  test.beforeEach(() => {
    if (modo === "falhar") throw new Error("CI sem Supabase local para testar Editar endereço");
  });

  test("edita o apelido e troca o principal pelo formulário, em 360x640", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    const email = emailUnico("editar-endereco");
    const senha = "senha-segura-123";
    await criarContaConfirmada(email, senha);
    await page.goto("/entrar?retorno=%2Fconta%2Fenderecos");
    await page.getByLabel("E-mail").fill(email);
    await page.getByLabel("Senha", { exact: true }).fill(senha);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(page).toHaveURL(/\/conta\/enderecos$/);
    inserirEndereco(email, { apelido: "Casa", padrao: true });
    inserirEndereco(email, { apelido: "Escritório", padrao: false });
    await page.reload();

    await page.getByRole("link", { name: "Editar: Escritório" }).click();
    await expect(page).toHaveURL(/\/conta\/enderecos\/[0-9a-f-]{36}\/editar$/);
    await expect(page.getByRole("heading", { name: "Editar Endereço", level: 1 })).toBeVisible();
    const sobra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(sobra).toBeLessThanOrEqual(0);

    const apelido = page.getByRole("combobox", { name: "Apelido do endereço" });
    await expect(apelido).toHaveValue("Escritório");
    await apelido.fill("Trabalho");
    await page.getByRole("checkbox", { name: "Definir como endereço principal" }).check();
    await page.getByRole("button", { name: "Salvar endereço" }).click();

    await expect(page).toHaveURL(/\/conta\/enderecos$/);
    const cartao = page.getByRole("listitem").filter({ hasText: "Trabalho" });
    await expect(cartao.getByText("Principal")).toBeVisible();
    await expect(page.getByRole("listitem").filter({ hasText: "Casa" })).not.toContainText(
      "Principal",
    );
    await expect(page.getByRole("button", { name: "Tornar principal: Casa" })).toBeVisible();
  });
});
