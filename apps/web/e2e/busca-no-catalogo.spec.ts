import type { Page } from "@playwright/test";
import { violacoes } from "./support/axe";
import { expect, test } from "./support/maior-de-idade";
import { aguardarRevelacao } from "./support/revelacao";

// Contra a API real com o seed do catálogo: 16 cervejas (a Maré Alta é uma American IPA).
test.use({ isMobile: false, hasTouch: false, viewport: { width: 390, height: 844 } });

const cards = (page: Page) => page.getByRole("article");
const campo = (page: Page) => page.getByRole("searchbox", { name: "Buscar cerveja" });

test("digitar acha pelo nome sem acento nem maiúscula, e Limpar busca volta ao catálogo inteiro", async ({
  page,
}) => {
  await page.goto("/catalogo");
  await aguardarRevelacao(page);
  await expect(cards(page)).toHaveCount(16);

  await campo(page).fill("MARE");
  await campo(page).press("Enter");

  await expect(page).toHaveURL(/\/catalogo\?busca=MARE$/);
  await expect(campo(page)).toHaveValue("MARE");
  await expect(cards(page).filter({ hasText: "Maré Alta" })).toHaveCount(1);
  expect(await cards(page).count()).toBeLessThan(16);

  await campo(page).fill("xyz");
  await campo(page).press("Enter");

  await expect(page.getByText("Nenhuma cerveja para “xyz”.").locator("visible=true")).toBeVisible();
  await expect(cards(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Limpar busca" }).click();

  await expect(page).toHaveURL(/\/catalogo$/);
  await expect(cards(page)).toHaveCount(16);
});

test("uma letra só não filtra: o campo avisa 'Digite ao menos 2 letras', recebe o foco e liga o aviso", async ({
  page,
}) => {
  await page.goto("/catalogo");
  await aguardarRevelacao(page);

  await campo(page).fill("a");
  await campo(page).press("Enter");

  const aviso = page.getByText("Digite ao menos 2 letras").locator("visible=true");
  await expect(aviso).toBeVisible();
  await expect(campo(page)).toBeFocused();
  await expect(campo(page)).toHaveValue("a");
  await expect(campo(page)).toHaveAttribute("aria-invalid", "true");
  await expect(campo(page)).toHaveAttribute(
    "aria-describedby",
    (await aviso.getAttribute("id")) ?? "",
  );
  await expect(cards(page)).toHaveCount(16);
});

test("a busca junto com a categoria mantém os dois na URL", async ({ page }) => {
  await page.goto("/catalogo?categoria=ipa");
  await aguardarRevelacao(page);

  await campo(page).fill("mare");
  await campo(page).press("Enter");

  // O formulário GET envia os campos escondidos antes do campo de busca.
  await expect(page).toHaveURL(/\/catalogo\?categoria=ipa&busca=mare$/);
  await expect(page.getByRole("button", { name: "IPA", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(cards(page).filter({ hasText: "Maré Alta" })).toHaveCount(1);
});

test("a tela da busca (resultado, vazio e termo curto) não tem violações do axe", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 640 });
  const todas: string[] = [];
  for (const rota of [
    "/catalogo?busca=mare",
    "/catalogo?busca=xyz",
    "/catalogo?busca=a",
    "/catalogo?categoria=ipa&busca=mare",
  ]) {
    await page.goto(rota);
    await expect(campo(page)).toBeVisible();
    await aguardarRevelacao(page);
    for (const v of await violacoes(page)) todas.push(`${rota} → ${v}`);
  }
  expect(todas).toEqual([]);
});
