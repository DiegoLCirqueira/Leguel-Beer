import { expect, test } from "./support/maior-de-idade";

import { aguardarRevelacao } from "./support/revelacao";
// Contra a API real com o seed do catálogo (o seed do CI tem 8 cervejas em destaque: a home mostra 6).
test.use({ isMobile: false, hasTouch: false, viewport: { width: 390, height: 844 } });

test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies([
    { name: "leguele_convidado", value: "1", url: baseURL ?? "http://localhost:3000" },
  ]);
});

type Destaque = { nome: string; esgotada: boolean };

async function destaquesDaApi(): Promise<Destaque[]> {
  const api = process.env.API_URL ?? "http://localhost:3333";
  const resposta = await fetch(`${api}/catalogo/destaques`);
  return ((await resposta.json()) as { itens: Destaque[] }).itens;
}

test("a home mostra até 6 destaques na ordem da API, com o selo nas esgotadas e Ver catálogo", async ({
  page,
}) => {
  const esperados = await destaquesDaApi();
  expect(esperados.length).toBeGreaterThan(0);
  expect(esperados.length).toBeLessThanOrEqual(6);

  await page.goto("/");
  await aguardarRevelacao(page);

  await expect(page.getByRole("heading", { level: 2, name: "Destaques da Leguelé" })).toBeVisible();
  const cards = page.getByRole("article");
  await expect(cards).toHaveCount(esperados.length);
  expect(await cards.getByRole("heading", { level: 3 }).allTextContents()).toEqual(
    esperados.map((d) => d.nome),
  );
  await expect(page.getByText("Esgotado")).toHaveCount(esperados.filter((d) => d.esgotada).length);
  await expect(page.getByRole("link", { name: "Ver catálogo" })).toHaveAttribute(
    "href",
    "/catalogo",
  );
});

test("a hierarquia de títulos da home é h1, h2 (herói e destaques) e h3 (cards)", async ({
  page,
}) => {
  await page.goto("/");
  await aguardarRevelacao(page);
  await expect(page.getByRole("heading", { level: 2, name: "Destaques da Leguelé" })).toBeVisible();

  const niveis = await page
    .locator("h1, h2, h3")
    .evaluateAll((titulos) => titulos.map((t) => Number(t.tagName.slice(1))));

  expect(niveis[0]).toBe(1);
  expect(niveis.filter((n) => n === 1)).toHaveLength(1);
  // Herói e "Destaques da Leguelé" são seções (h2); os cards dos destaques vêm abaixo (h3).
  expect(niveis.slice(1, 3)).toEqual([2, 2]);
  expect(niveis.slice(3).every((n) => n === 3)).toBe(true);
});

test("Ver catálogo abre o catálogo sem filtros", async ({ page }) => {
  await page.goto("/");
  await aguardarRevelacao(page);

  await page.getByRole("link", { name: "Ver catálogo" }).click();

  // O conteúdo do catálogo é coberto em catalogo.spec.ts; aqui só o destino do link.
  await expect(page).toHaveURL(/\/catalogo$/);
});

test("em 195x422 (zoom de 200%) a home não tem rolagem horizontal", async ({ page }) => {
  await page.setViewportSize({ width: 195, height: 422 });
  await page.goto("/");
  await aguardarRevelacao(page);
  await expect(page.getByRole("article").first()).toBeVisible();

  const excesso = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );

  expect(excesso).toBeLessThanOrEqual(0);
});

test("em 390x844 os 2 cards, os pontos e a faixa de confiança cabem na primeira tela, sem rolar", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await aguardarRevelacao(page);

  const faixa = page.getByText("Direto de Maceió/AL");
  await expect(faixa).toBeVisible();
  const abas = (await page.getByRole("navigation", { name: "Principal" }).boundingBox())!;
  const caixa = (await faixa.boundingBox())!;
  expect(caixa.y + caixa.height).toBeLessThanOrEqual(abas.y);
  // O "+" e o preço do primeiro card também ficam acima das abas.
  const mais = (await page
    .getByRole("button", { name: /^Adicionar / })
    .first()
    .boundingBox())!;
  expect(mais.y + mais.height).toBeLessThanOrEqual(abas.y);
});

test("em 412x915 a faixa de confiança chega perto das abas, sem espaço morto", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await page.goto("/");
  await aguardarRevelacao(page);

  const faixa = (await page.getByText("Direto de Maceió/AL").boundingBox())!;
  const abas = (await page.getByRole("navigation", { name: "Principal" }).boundingBox())!;
  expect(faixa.y + faixa.height).toBeLessThanOrEqual(abas.y);
  expect(abas.y - (faixa.y + faixa.height)).toBeLessThanOrEqual(60);
});

test("o card inteiro é clicável: tocar na garrafa abre a página da cerveja", async ({ page }) => {
  await page.goto("/");
  await aguardarRevelacao(page);
  const card = page.getByRole("article").first();
  const nome = (await card.getByRole("heading", { level: 3 }).textContent())!;
  const caixa = (await card.boundingBox())!;

  // Canto superior esquerdo do card: fundo da cena, longe do nome e do "+".
  await page.mouse.click(caixa.x + 20, caixa.y + 20);

  await expect(page).toHaveURL(/\/catalogo\/.+/);
  await expect(page.getByRole("heading", { level: 1, name: nome })).toBeVisible();
});

test("os pontos do carrossel são botões que levam à página, e o ponto atual acompanha", async ({
  page,
}) => {
  await page.goto("/");
  await aguardarRevelacao(page);
  const pontos = page.getByRole("button", { name: /^Destaques, página/ });
  const total = await pontos.count();
  expect(total).toBeGreaterThan(1);
  await expect(pontos.first()).toHaveAttribute("aria-current", "true");

  await pontos.nth(1).click();

  await expect(pontos.nth(1)).toHaveAttribute("aria-current", "true");
  const lista = page.getByRole("list").filter({ has: page.getByRole("article") });
  expect(await lista.evaluate((el) => el.scrollLeft)).toBeGreaterThan(100);
});

test("arrastar o carrossel com o mouse muda de página, sem abrir o card", async ({ page }) => {
  await page.goto("/");
  await aguardarRevelacao(page);
  const lista = page.getByRole("list").filter({ has: page.getByRole("article") });
  const caixa = (await lista.boundingBox())!;
  const y = caixa.y + caixa.height / 2;

  await page.mouse.move(caixa.x + caixa.width - 30, y);
  await page.mouse.down();
  await page.mouse.move(caixa.x + 40, y, { steps: 8 });
  await page.mouse.up();

  await expect(page).toHaveURL((url) => url.pathname === "/");
  await expect(page.getByRole("button", { name: /^Destaques, página 2/ })).toHaveAttribute(
    "aria-current",
    "true",
  );
});

test("os cards do carrossel têm a mesma altura, qualquer que seja o nome", async ({ page }) => {
  await page.goto("/");
  await aguardarRevelacao(page);

  const alturas = await page
    .getByRole("article")
    .evaluateAll((cards) => cards.map((c) => Math.round(c.getBoundingClientRect().height)));

  expect(new Set(alturas).size).toBe(1);
});

test("o aviso de adicionar some em cerca de 2 s e fecha com um toque em qualquer parte", async ({
  page,
}) => {
  await page.goto("/");
  await aguardarRevelacao(page);
  const aviso = page.getByRole("status");

  await page
    .getByRole("button", { name: /^Adicionar / })
    .first()
    .click();
  await expect(aviso).toBeVisible();
  await expect(aviso).toBeHidden({ timeout: 3500 });

  await page
    .getByRole("button", { name: /^Adicionar / })
    .first()
    .click();
  await expect(aviso).toBeVisible();
  await page.getByRole("heading", { level: 2, name: "Destaques da Leguelé" }).click();
  await expect(aviso).toBeHidden({ timeout: 1000 });
});

// A chamada só entra onde a home tem folga de uma linha: 880 px de altura visível ou mais.
for (const medida of [
  { width: 412, height: 915 },
  { width: 390, height: 880 },
]) {
  test(`em ${medida.width}x${medida.height} a chamada do Clube fica entre os destaques e a faixa de confiança`, async ({
    page,
  }) => {
    await page.setViewportSize(medida);
    await page.goto("/");
    await aguardarRevelacao(page);

    const chamada = page.getByText("Clube do Leguelé");
    await expect(chamada).toBeVisible();
    const caixa = (await chamada.boundingBox())!;
    const faixa = (await page.getByText("Direto de Maceió/AL").boundingBox())!;
    const card = (await page.getByRole("article").first().boundingBox())!;
    expect(caixa.y).toBeGreaterThanOrEqual(card.y + card.height);
    expect(caixa.y + caixa.height).toBeLessThanOrEqual(faixa.y);
    const rolagem = await page.evaluate(
      () => document.documentElement.scrollHeight - window.innerHeight,
    );
    expect(rolagem).toBeLessThanOrEqual(0);
  });
}

for (const medida of [
  { width: 390, height: 879 },
  { width: 390, height: 844 },
  { width: 360, height: 640 },
]) {
  test(`em ${medida.width}x${medida.height} a chamada do Clube não aparece`, async ({ page }) => {
    await page.setViewportSize(medida);
    await page.goto("/");
    await aguardarRevelacao(page);

    await expect(page.getByText("Direto de Maceió/AL")).toBeAttached();
    await expect(page.getByText("Clube do Leguelé")).toBeHidden();
  });
}
