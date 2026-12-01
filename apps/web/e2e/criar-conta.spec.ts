import { expect, test } from "./support/maior-de-idade";

test.describe("criar conta em 360x780", () => {
  test.use({ viewport: { width: 360, height: 780 } });

  test("não tem rolagem horizontal", async ({ page }) => {
    await page.goto("/criar-conta");

    const excesso = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(excesso).toBeLessThanOrEqual(0);
  });

  // Links dentro da frase (Termos de Uso, Política de Privacidade) ficam de fora: são texto corrido.
  test("os controles têm área de toque de pelo menos 44 px", async ({ page }) => {
    await page.goto("/criar-conta");

    const controles = [
      page.getByRole("link", { name: "Voltar" }),
      page.getByRole("button", { name: "Mostrar senha" }).first(),
      page.getByRole("button", { name: "Criar conta" }),
      page.getByRole("link", { name: "Entrar" }),
    ];
    for (const controle of controles) {
      const caixa = await controle.boundingBox();
      expect(caixa?.height ?? 0).toBeGreaterThanOrEqual(43);
    }
  });

  test("formulário vazio mostra as mensagens junto de cada campo", async ({ page }) => {
    await page.goto("/criar-conta");

    await page.getByRole("button", { name: "Criar conta" }).click();

    await expect(page.getByText("Informe seu nome completo.")).toBeVisible();
    await expect(page.getByText("Informe um e-mail válido.")).toBeVisible();
    await expect(page.getByText("Informe uma data de nascimento válida.")).toBeVisible();
    await expect(page.getByText("A senha precisa ter pelo menos 8 caracteres.")).toBeVisible();
    await expect(page.getByText("Aceite os termos para criar sua conta.")).toBeVisible();
  });

  test("a data ganha a máscara e a confirmação diferente é recusada", async ({ page }) => {
    await page.goto("/criar-conta");
    await page.getByLabel("Nome completo").fill("Ana Souza");
    await page.getByLabel("E-mail").fill("ana@exemplo.com");
    await page.getByLabel("Data de nascimento").fill("15031992");
    await page.getByLabel("Senha", { exact: true }).fill("senha-segura");
    await page.getByLabel("Confirmar senha").fill("outra-senha");
    await page.getByRole("checkbox", { name: /Li e concordo com os Termos de Uso/ }).check();

    await expect(page.getByLabel("Data de nascimento")).toHaveValue("15/03/1992");
    await page.getByRole("button", { name: "Criar conta" }).click();

    await expect(page.getByText("As senhas não conferem.")).toBeVisible();
  });

  test("menor de 18 anos não cria conta: a mensagem aparece no campo da data e o link não é enviado", async ({
    page,
  }) => {
    const hoje = new Date();
    const menor = `${String(hoje.getDate()).padStart(2, "0")}${String(hoje.getMonth() + 1).padStart(2, "0")}${hoje.getFullYear() - 17}`;
    await page.goto("/criar-conta");
    await page.getByLabel("Nome completo").fill("Bia Menor");
    await page.getByLabel("E-mail").fill("bia@exemplo.com");
    await page.getByLabel("Senha", { exact: true }).fill("senha-segura");
    await page.getByLabel("Confirmar senha").fill("senha-segura");
    await page.getByLabel("Data de nascimento").fill(menor);
    await page.getByRole("checkbox", { name: /Li e concordo com os Termos de Uso/ }).check();

    await page.getByRole("button", { name: "Criar conta" }).click();

    await expect(
      page.getByText("Você precisa ter 18 anos ou mais para criar a conta."),
    ).toBeVisible();
    await expect(page.getByLabel("Data de nascimento")).toBeFocused();
    await expect(page.getByText(/Enviamos um link de confirmação/)).toHaveCount(0);
  });

  test("os termos abrem em nova aba e o formulário continua preenchido", async ({ page }) => {
    await page.goto("/criar-conta");
    await page.getByLabel("Nome completo").fill("Ana Souza");

    const [aba] = await Promise.all([
      page.context().waitForEvent("page"),
      page.locator("main").getByRole("link", { name: "Termos de Uso" }).click(),
    ]);
    await aba.waitForLoadState();

    expect(aba.url()).toMatch(/\/termos$/);
    await expect(page).toHaveURL(/\/criar-conta$/);
    await expect(page.getByLabel("Nome completo")).toHaveValue("Ana Souza");
  });
});

test.describe("criar conta em 390x844", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("não tem rolagem horizontal", async ({ page }) => {
    await page.goto("/criar-conta");

    const excesso = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(excesso).toBeLessThanOrEqual(0);
  });
});
