import type { Page } from "@playwright/test";
import { expect, test } from "./support/maior-de-idade";

import { aguardarRevelacao } from "./support/revelacao";
// Contra a API real com o seed do catálogo: 16 cervejas, 4 por categoria, 1 esgotada (Leguelé Comendador).
test.use({ isMobile: false, hasTouch: false, viewport: { width: 390, height: 844 } });

const cards = (page: Page) => page.getByRole("article");
const resultCount = (page: Page, count: number) =>
  page.getByRole("heading", {
    level: 2,
    name: `${count} ${count === 1 ? "cerveja encontrada" : "cervejas encontradas"}`,
    exact: true,
  });

test("os chips são só de texto, na ordem do design, e a contagem total aparece", async ({
  page,
}) => {
  await page.goto("/catalogo");
  await aguardarRevelacao(page);

  const chips = page.getByRole("navigation", { name: "Categorias" }).getByRole("button");
  await expect(chips).toHaveText(["Todas", "IPA", "Malt", "Frutas", "Lager"]);
  await expect(resultCount(page, 16)).toBeVisible();
  await expect(cards(page)).toHaveCount(16);
});

test("tocar num chip filtra pela categoria na URL", async ({ page }) => {
  await page.goto("/catalogo");
  await aguardarRevelacao(page);

  await page.getByRole("button", { name: "IPA", exact: true }).click();

  await expect(page).toHaveURL(/\/catalogo\?categoria=ipa$/);
  await expect(resultCount(page, 4)).toBeVisible();
  await expect(cards(page)).toHaveCount(4);
  await expect(page.getByRole("button", { name: "Todas", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "IPA", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("filtros por faixa vêm da URL e a tela oferece Limpar filtros", async ({ page }) => {
  await page.goto("/catalogo?teor=6-ou-mais&ibu=40-ou-mais");
  await aguardarRevelacao(page);

  await expect(resultCount(page, 3)).toBeVisible();
  await expect(cards(page).filter({ hasText: "Maré Alta" })).toHaveCount(1);
  await expect(cards(page).filter({ hasText: "Leguelé Maceió IPA" })).toHaveCount(1);
  await expect(cards(page).filter({ hasText: "Jaraguá Hazy IPA" })).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Limpar filtros" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Filtrar/ })).toHaveCount(0);
});

test("Ordenar por: começa em Mais populares e a escolha vai para a URL", async ({ page }) => {
  await page.goto("/catalogo");
  await aguardarRevelacao(page);

  const ordenar = page.getByRole("combobox", { name: "Ordenar por:" });
  await expect(ordenar).toHaveValue("relevancia");
  await ordenar.selectOption({ label: "Menor preço" });

  await expect(page).toHaveURL(/\/catalogo\?ordem=menor-preco$/);
  await expect(page.getByRole("combobox", { name: "Ordenar por:" })).toHaveValue("menor-preco");
});

test("a esgotada vai para o fim com o selo e o Adicionar desabilitado; só disponíveis a esconde", async ({
  page,
}) => {
  await page.goto("/catalogo");
  await aguardarRevelacao(page);

  const ultimo = cards(page).last();
  await expect(ultimo).toContainText("Leguelé Comendador");
  await expect(ultimo.getByText("Esgotado")).toBeVisible();
  await expect(ultimo.getByRole("button", { name: "Adicionar" })).toBeDisabled();

  await page.goto("/catalogo?disponiveis=true");
  await aguardarRevelacao(page);

  await expect(resultCount(page, 15)).toBeVisible();
  await expect(cards(page).getByText("Esgotado")).toHaveCount(0);
});

test("sem resultado mostra a mensagem e Limpar filtros volta ao catálogo inteiro", async ({
  page,
}) => {
  await page.goto("/catalogo?teor=abaixo-de-4-5&ibu=40-ou-mais");
  await aguardarRevelacao(page);

  await expect(
    page.getByRole("main").getByText("Nenhuma cerveja encontrada com esses filtros."),
  ).toBeVisible();
  await expect(resultCount(page, 0)).toBeVisible();
  await page.getByRole("button", { name: "Limpar filtros" }).click();

  await expect(page).toHaveURL(/\/catalogo$/);
  await expect(resultCount(page, 16)).toBeVisible();
});

test("menor preço e maior preço ordenam a lista, com a esgotada sempre no fim", async ({
  page,
}) => {
  const precos = async () => {
    await expect(cards(page)).toHaveCount(16);
    const textos = await cards(page).getByText(/^R\$/).allTextContents();
    expect(textos).toHaveLength(16);
    return textos.map((t) => Number(t.replace(/[^\d,]/g, "").replace(",", ".")));
  };

  await page.goto("/catalogo?ordem=menor-preco");
  await aguardarRevelacao(page);
  const crescente = (await precos()).slice(0, 15);
  expect(crescente).toEqual([...crescente].sort((a, b) => a - b));
  await expect(cards(page).last()).toContainText("Esgotado");

  await page.goto("/catalogo?ordem=maior-preco");
  await aguardarRevelacao(page);
  const decrescente = (await precos()).slice(0, 15);
  expect(decrescente).toEqual([...decrescente].sort((a, b) => b - a));
  await expect(cards(page).last()).toContainText("Esgotado");
});

test("em 195x422 (zoom de 200%) o catálogo não tem rolagem horizontal", async ({ page }) => {
  await page.setViewportSize({ width: 195, height: 422 });
  await page.goto("/catalogo");
  await aguardarRevelacao(page);
  await expect(cards(page).first()).toBeVisible();

  const excesso = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );

  expect(excesso).toBeLessThanOrEqual(0);
});

test("combinar categoria, faixa e ordem mostra a lista certa e Limpar filtros ao lado da contagem desfaz tudo", async ({
  page,
}) => {
  await page.goto("/catalogo?categoria=ipa&teor=6-ou-mais&ordem=menor-preco");
  await aguardarRevelacao(page);

  await expect(resultCount(page, 3)).toBeVisible();
  const nomes = await cards(page).getByRole("heading", { level: 3 }).allTextContents();
  expect(nomes).toEqual(["Leguelé Maceió IPA", "Maré Alta", "Jaraguá Hazy IPA"]);

  await page.getByRole("button", { name: "Limpar filtros" }).click();

  await expect(page).toHaveURL(/\/catalogo$/);
  await expect(resultCount(page, 16)).toBeVisible();
  await expect(page.getByRole("button", { name: "Limpar filtros" })).toHaveCount(0);
});

test("o catálogo não tem Filtrar nem bottom sheet de filtros", async ({ page }) => {
  await page.goto("/catalogo");
  await aguardarRevelacao(page);

  await expect(page.getByRole("heading", { level: 1, name: "Nosso Catálogo" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Filtrar/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Frutas", exact: true }).click();

  await expect(page).toHaveURL(/\/catalogo\?categoria=frutas$/);
  await expect(page.getByRole("button", { name: "Frutas", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("categoria que não existe na URL é ignorada: Todas marcada e sem Limpar filtros", async ({
  page,
}) => {
  await page.goto("/catalogo?categoria=nao-existe");
  await aguardarRevelacao(page);

  await expect(page.getByRole("button", { name: "Todas", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByRole("button", { name: "Limpar filtros" })).toHaveCount(0);
  await expect(cards(page).first()).toBeVisible();
});
