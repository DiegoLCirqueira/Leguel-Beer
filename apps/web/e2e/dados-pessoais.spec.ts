import { expect, test } from "./support/maior-de-idade";
import { criarContaConfirmada, emailUnico, modo } from "./support/supabase-local";

test.describe("Dados pessoais", () => {
  test.skip(modo === "pular", "precisa do Supabase local");
  test.beforeEach(() => {
    if (modo === "falhar") throw new Error("CI sem Supabase local para testar Dados pessoais");
  });

  test("edita telefone e nascimento pela Conta, em 360x640, e os valores aparecem em Meus dados", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    const email = emailUnico("dados-pessoais");
    const senha = "senha-segura-123";
    await criarContaConfirmada(email, senha);
    await page.goto("/entrar?retorno=%2Fconta");
    await page.getByLabel("E-mail").fill(email);
    await page.getByLabel("Senha", { exact: true }).fill(senha);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(page).toHaveURL(/\/conta$/);

    await page.getByRole("link", { name: "Editar" }).click();
    await expect(page).toHaveURL(/\/conta\/dados-pessoais$/);
    await expect(page.getByRole("heading", { level: 1, name: "Dados pessoais" })).toBeVisible();
    await expect(page.getByLabel("E-mail")).toHaveAttribute("readonly", "");
    const sobra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(sobra).toBeLessThanOrEqual(0);

    await page.getByLabel("Data de nascimento").fill("31/02/1990");
    await page.getByRole("button", { name: "Salvar alterações" }).click();
    await expect(page.getByText("Informe uma data de nascimento válida.")).toBeVisible();

    await page.getByLabel("Telefone (opcional)").fill("82998765432");
    await expect(page.getByLabel("Telefone (opcional)")).toHaveValue("(82) 99876-5432");
    await page.getByLabel("Data de nascimento").fill("15031992");
    await page.getByRole("button", { name: "Salvar alterações" }).click();
    await expect(page.getByText("Perfil atualizado")).toBeVisible();

    await page.goto("/conta");
    const cartao = page.getByRole("region", { name: "Meus dados" });
    await expect(cartao).toContainText("(82) 99876-5432");
    await expect(cartao).toContainText("15/03/1992");
  });

  test("quem não entrou é levado a entrar", async ({ page }) => {
    await page.goto("/conta/dados-pessoais");

    await expect(page).toHaveURL(/\/entrar\?retorno=%2Fconta%2Fdados-pessoais/);
  });
});
