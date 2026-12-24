import { test as semConfirmacao } from "@playwright/test";
import { expect, test } from "./support/maior-de-idade";

for (const caminho of ["/boas-vindas", "/entregas", "/criar-conta"]) {
  test(`${caminho} não fala em projeto de portfólio`, async ({ page }) => {
    await page.goto(caminho);

    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await expect(page.getByText(/portfólio/i)).toHaveCount(0);
  });
}

// Texto de 16/12 (termos-privacidade.md): o portfólio só aparece onde a spec manda. Nos Termos, no
// item 1 (projeto de portfólio, sem fins lucrativos, pagamento apenas visual); na Privacidade, só
// na retenção (item 6, dados de demonstração apagados ao encerrar o projeto).
test("/termos avisa que é projeto de portfólio, sem fins lucrativos, com pagamento apenas visual", async ({
  page,
}) => {
  await page.goto("/termos");

  await expect(page.getByRole("heading", { level: 1, name: "Termos de Uso" })).toBeVisible();
  await expect(page.getByText(/portfólio/i)).toHaveCount(1);
  await expect(
    page.getByText(/projeto de portfólio, sem fins lucrativos.*o pagamento é apenas visual/),
  ).toBeVisible();
});

test("/privacidade só fala em portfólio na retenção dos dados de demonstração", async ({
  page,
}) => {
  await page.goto("/privacidade");

  await expect(
    page.getByRole("heading", { level: 1, name: "Política de Privacidade" }),
  ).toBeVisible();
  await expect(page.getByText(/portfólio/i)).toHaveCount(1);
  await expect(
    page.getByText(/Como este é um projeto de portfólio, ao encerrar o projeto/),
  ).toBeVisible();
});

semConfirmacao("a pergunta de maioridade não fala em projeto de portfólio", async ({ page }) => {
  await page.goto("/maioridade");

  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText(/portfólio/i)).toHaveCount(0);
});
