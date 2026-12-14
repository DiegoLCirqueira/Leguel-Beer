import { expect, test } from "./support/maior-de-idade";
import { expectBeerPhoto } from "./support/beer-photo";
import { aguardarRevelacao } from "./support/revelacao";

// Contra a API real com o seed do catálogo: Maré Alta (R$ 32,00, antes R$ 36,90, 24 em estoque) e
// Leguelé Comendador (esgotada).
test.use({ isMobile: false, hasTouch: false, viewport: { width: 390, height: 844 } });

test("a página da Maré Alta exibe a foto da garrafa servida pelo site", async ({ page }) => {
  await page.goto("/catalogo/mare-alta");
  await aguardarRevelacao(page);

  await expect(page.getByRole("heading", { level: 1, name: "Maré Alta" })).toBeVisible();
  await expectBeerPhoto(
    page,
    page.getByRole("img", { name: "Maré Alta, American IPA" }),
    "mare-alta",
  );
});

test("a ficha da Maré Alta mostra nome, estilo, selo, ficha técnica, preço com desconto e descrição", async ({
  page,
}) => {
  await page.goto("/catalogo/mare-alta");
  await aguardarRevelacao(page);

  await expect(page.getByRole("heading", { level: 1, name: "Maré Alta" })).toBeVisible();
  await expect(page.getByText("American IPA", { exact: true })).toBeVisible();
  await expect(page.getByText("IPAS", { exact: true })).toBeVisible();
  const ficha = page.getByRole("list", { name: "Ficha técnica" });
  await expect(ficha).toContainText("6,5%");
  await expect(ficha).toContainText("65");
  await expect(ficha).toContainText("330 ml");
  await expect(page.getByText(/R\$\s*32,00/).first()).toBeVisible();
  await expect(page.locator("s")).toContainText(/R\$\s*36,90/);
  await expect(page.getByText("-13%")).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Sobre a cerveja" })).toBeVisible();
  await expect(page.getByText("Frete grátis em compras a partir de R$ 150,00")).toBeVisible();
  await expect(page.getByText(/em estoque!/)).toHaveCount(0);
});

test("cerveja sem preço anterior não mostra desconto", async ({ page }) => {
  await page.goto("/catalogo/leguele-carnaval");
  await aguardarRevelacao(page);

  await expect(page.getByRole("heading", { level: 1, name: "Leguelé Carnaval" })).toBeVisible();
  await expect(page.locator("s")).toHaveCount(0);
  await expect(page.getByText(/^-\d+%$/)).toHaveCount(0);
});

test("a esgotada mostra o selo, sem seletor, e o botão fica desabilitado", async ({ page }) => {
  await page.goto("/catalogo/leguele-comendador");
  await aguardarRevelacao(page);

  await expect(page.getByText("Esgotado", { exact: true })).toBeVisible();
  await expect(page.getByRole("group", { name: /Quantidade/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Adicionar à geladeira" })).toBeDisabled();
});

test("slug que não existe mostra Cerveja não encontrada e Ver catálogo leva ao catálogo", async ({
  page,
}) => {
  await page.goto("/catalogo/nao-existe");
  await aguardarRevelacao(page);

  await expect(
    page.getByRole("heading", { level: 1, name: "Cerveja não encontrada" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Ver catálogo" }).click();

  await expect(page).toHaveURL(/\/catalogo$/);
});

test("o seletor sobe de 1 até a quantidade e o botão fixo fica no pé da tela, sem a barra da loja", async ({
  page,
}) => {
  await page.goto("/catalogo/mare-alta");
  await aguardarRevelacao(page);

  const grupo = page.getByRole("group", { name: "Quantidade de Maré Alta" });
  await expect(grupo).toContainText("1");
  for (let i = 0; i < 3; i++)
    await page.getByRole("button", { name: "Aumentar quantidade" }).click();
  await expect(grupo).toContainText("4");
  await expect(
    page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Produtos" }),
  ).toHaveAttribute("aria-current", "page");
  const botao = await page.getByRole("button", { name: "Adicionar à geladeira" }).boundingBox();
  expect((botao?.y ?? 0) + (botao?.height ?? 0)).toBeLessThanOrEqual(844);
  const abas = await page.getByRole("navigation", { name: "Principal" }).boundingBox();
  // O botão fixo fica logo acima das abas (a altura delas é medida, não repetida aqui).
  expect((botao?.y ?? 0) + (botao?.height ?? 0)).toBeLessThanOrEqual((abas?.y ?? 0) + 1);
  expect(botao?.y ?? 0).toBeGreaterThan((abas?.y ?? 0) - 100);

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const frete = await page.getByText("Frete grátis em compras a partir de R$ 150,00").boundingBox();
  expect((frete?.y ?? 0) + (frete?.height ?? 0)).toBeLessThanOrEqual(botao?.y ?? 0);
});

test("o card do catálogo abre a página da cerveja", async ({ page }) => {
  await page.goto("/catalogo");
  await aguardarRevelacao(page);

  // Espera por sinais, não por tempo: o card pronto (com o destino certo) e a navegação concluída.
  // Se o card não chegar ou a navegação travar, a falha aponta qual dos dois passos foi (em vez de
  // estourar os 30 s do teste sem dizer onde).
  const card = page.getByRole("link", { name: "Maré Alta" });
  await expect(card).toHaveAttribute("href", "/catalogo/mare-alta", { timeout: 10_000 });
  await Promise.all([page.waitForURL(/\/catalogo\/mare-alta$/, { timeout: 15_000 }), card.click()]);

  await expect(page).toHaveURL(/\/catalogo\/mare-alta$/);
  await expect(page.getByRole("heading", { level: 1, name: "Maré Alta" })).toBeVisible();
});

test("em 195x422 (zoom de 200%) não há rolagem horizontal e o botão fixo segue à vista", async ({
  page,
}) => {
  await page.setViewportSize({ width: 195, height: 422 });
  await page.goto("/catalogo/mare-alta");
  await aguardarRevelacao(page);
  await expect(page.getByRole("heading", { level: 1, name: "Maré Alta" })).toBeVisible();

  const excesso = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );

  expect(excesso).toBeLessThanOrEqual(0);
  await expect(page.getByRole("button", { name: "Adicionar à geladeira" })).toBeInViewport({
    ratio: 1,
  });
});

test("/catalogo/destaques não é cerveja: mostra Cerveja não encontrada, não erro", async ({
  page,
}) => {
  await page.goto("/catalogo/destaques");
  await aguardarRevelacao(page);

  await expect(
    page.getByRole("heading", { level: 1, name: "Cerveja não encontrada" }),
  ).toBeVisible();
  // Não vale contar role=alert: o build de produção do Next injeta o next-route-announcer (alert vazio).
  await expect(page.getByText("Não foi possível carregar a cerveja agora.")).toHaveCount(0);
});

test("Voltar da página de produto volta ao catálogo quando veio dele", async ({ page }) => {
  await page.goto("/catalogo");
  await aguardarRevelacao(page);
  await page.getByRole("link", { name: "Maré Alta" }).click();
  await expect(page).toHaveURL(/\/catalogo\/mare-alta$/);

  await page.getByRole("link", { name: "Voltar" }).click();

  await expect(page).toHaveURL(/\/catalogo$/);
});

test("Voltar do produto devolve o catálogo com o filtro de categoria que estava na URL", async ({
  page,
}) => {
  await page.goto("/catalogo?categoria=ipa");
  await aguardarRevelacao(page);
  await page.getByRole("link", { name: "Maré Alta" }).click();
  await expect(page).toHaveURL(/\/catalogo\/mare-alta$/);

  await page.getByRole("link", { name: "Voltar" }).click();

  await expect(page).toHaveURL(/\/catalogo\?categoria=ipa$/);
  await expect(page.getByRole("button", { name: "IPA", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("Voltar volta à home para quem abriu a cerveja pelos destaques", async ({
  page,
  context,
  baseURL,
}) => {
  await context.addCookies([
    { name: "leguele_convidado", value: "1", url: baseURL ?? "http://localhost:3000" },
  ]);
  await page.goto("/");
  await aguardarRevelacao(page);
  await page
    .getByRole("region", { name: "Destaques da Leguelé" })
    .getByRole("link", { name: "Maré Alta" })
    .click();
  await expect(page).toHaveURL(/\/catalogo\/mare-alta$/);

  await page.getByRole("link", { name: "Voltar" }).click();

  await expect(page).toHaveURL((url) => url.pathname === "/");
});

test("Voltar em link direto (sem página anterior do site) vai ao catálogo", async ({ page }) => {
  await page.goto("/catalogo/mare-alta");
  await aguardarRevelacao(page);

  await page.getByRole("link", { name: "Voltar" }).click();

  await expect(page).toHaveURL(/\/catalogo$/);
});

for (const tamanho of [
  { width: 320, height: 568 },
  { width: 360, height: 640 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
]) {
  test(`em ${tamanho.width}x${tamanho.height} o card de preço cabe, o total acompanha a quantidade e não há rolagem horizontal`, async ({
    page,
  }) => {
    await page.setViewportSize(tamanho);
    await page.goto("/catalogo/mare-alta");
    await aguardarRevelacao(page);

    const card = page.getByRole("group", { name: "Quantidade e preço" });
    await card.getByRole("button", { name: "Aumentar quantidade" }).click();
    await card.getByRole("button", { name: "Aumentar quantidade" }).click();
    await expect(card.getByText("R$ 96,00")).toBeVisible();
    const caixa = (await card.boundingBox())!;
    expect(caixa.x + caixa.width).toBeLessThanOrEqual(tamanho.width);
    const excesso = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(excesso).toBeLessThanOrEqual(0);

    // O fio entre Quantidade e Total só existe com os dois na mesma linha.
    const quantidade = (await card.getByText("Quantidade", { exact: true }).boundingBox())!;
    const total = (await card.getByText("Total", { exact: true }).boundingBox())!;
    const fio = await card
      .getByText("Quantidade", { exact: true })
      .locator("xpath=..")
      .evaluate((el) => parseFloat(getComputedStyle(el).borderRightWidth));
    expect(fio > 0).toBe(total.y < quantidade.y + quantidade.height);
  });
}

for (const tamanho of [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
]) {
  test(`em ${tamanho.width}x${tamanho.height} a garrafa é grande, à esquerda do texto, e o card de preço aparece sem esconder atrás da barra`, async ({
    page,
  }) => {
    await page.setViewportSize(tamanho);
    await page.goto("/catalogo/mare-alta");
    await aguardarRevelacao(page);

    const garrafa = (await page.getByRole("img", { name: /Maré Alta/ }).boundingBox())!;
    const titulo = (await page.getByRole("heading", { level: 1 }).boundingBox())!;
    expect(garrafa.width).toBeGreaterThanOrEqual(tamanho.width * 0.32);
    expect(garrafa.height).toBeGreaterThanOrEqual(tamanho.height * 0.3);
    expect(garrafa.x + garrafa.width).toBeLessThanOrEqual(titulo.x + 1);

    // Rolando até o fim, o card de preço fica acima da barra do botão, não escondido por ela.
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const card = (await page.getByRole("group", { name: "Quantidade e preço" }).boundingBox())!;
    const botao = (await page
      .getByRole("button", { name: "Adicionar à geladeira" })
      .boundingBox())!;
    expect(card.y + card.height).toBeLessThanOrEqual(botao.y);
  });
}
