import { expect, test } from "./support/maior-de-idade";

test.use({ isMobile: false, hasTouch: false });

for (const medida of [
  { width: 390, height: 844 },
  { width: 360, height: 600 },
  { width: 195, height: 422 },
]) {
  test(`em ${medida.width}x${medida.height}, o conteúdo de cada card fica dentro dele e o Adicionar tem 44 px`, async ({
    page,
  }) => {
    await page.setViewportSize(medida);
    await page.goto("/dev/tokens");

    const cards = page.getByRole("article");
    expect(await cards.count()).toBe(2);
    for (const card of await cards.all()) {
      await card.scrollIntoViewIfNeeded();
      const caixa = await card.boundingBox();
      const dentro = await card.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return Array.from(el.querySelectorAll("h3, p, span, button"))
          .filter((filho) => {
            if (filho.classList.contains("sr-only")) return false;
            const f = filho.getBoundingClientRect();
            return f.width > 0 && (f.left < r.left - 1 || f.right > r.right + 1);
          })
          .map((f) => f.textContent?.trim().slice(0, 20));
      });
      expect(dentro, "elementos para fora do card").toEqual([]);
      const botao = await card.getByRole("button", { name: "Adicionar" }).boundingBox();
      expect(botao?.height ?? 0).toBeGreaterThanOrEqual(44);
      expect((botao?.x ?? 0) + (botao?.width ?? 0)).toBeLessThanOrEqual(
        (caixa?.x ?? 0) + (caixa?.width ?? 0) + 1,
      );
    }
    const excesso = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(excesso).toBeLessThanOrEqual(0);
  });
}

test("o selo Esgotado fica dentro do card e não cobre o estilo, o nome nem o botão", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dev/tokens");
  const card = page.getByRole("article").filter({ hasText: "Cupuaçu Ale" });
  await card.scrollIntoViewIfNeeded();

  const caixaCard = await card.boundingBox();
  const selo = await card.getByText("Esgotado").boundingBox();
  const estilo = await card.locator("span.rounded-2xl").first().boundingBox();
  const nome = await card.getByRole("heading").boundingBox();
  const botao = await card.getByRole("button", { name: "Adicionar" }).boundingBox();

  type Caixa = { x: number; y: number; width: number; height: number } | null;
  const cobre = (a: Caixa, b: Caixa) =>
    !!a &&
    !!b &&
    a.x < b.x + b.width &&
    b.x < a.x + a.width &&
    a.y < b.y + b.height &&
    b.y < a.y + a.height;

  expect(selo, "selo visível").not.toBeNull();
  expect((selo?.x ?? 0) >= (caixaCard?.x ?? 0) - 1).toBe(true);
  expect((selo?.x ?? 0) + (selo?.width ?? 0)).toBeLessThanOrEqual(
    (caixaCard?.x ?? 0) + (caixaCard?.width ?? 0) + 1,
  );
  expect(cobre(selo, estilo), "selo sobre o estilo").toBe(false);
  expect(cobre(selo, nome), "selo sobre o nome").toBe(false);
  expect(cobre(selo, botao), "selo sobre o botão").toBe(false);
});

for (const largura of [320, 360, 390]) {
  test(`o estilo mais longo do seed fica em uma linha dentro do card em ${largura}x700`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: largura, height: 700 });
    await page.goto("/catalogo");
    const card = page.getByRole("article").filter({ hasText: "Avermelhou" });
    await card.scrollIntoViewIfNeeded();
    const pilula = card.getByText("Red Ale (hibisco e frutas vermelhas)");
    const caixaDoCard = (await card.boundingBox())!;
    const caixa = (await pilula.boundingBox())!;

    // Uma linha: 11-12 px de texto com folga de padding cabem em até 24 px de altura.
    expect(caixa.height, "pílula em mais de uma linha").toBeLessThanOrEqual(24);
    expect(caixa.x + caixa.width, "pílula passa da borda do card").toBeLessThanOrEqual(
      caixaDoCard.x + caixaDoCard.width,
    );
    const cortado = await pilula.evaluate((el) => el.scrollWidth > el.clientWidth);
    if (cortado)
      await expect(pilula).toHaveAttribute("title", "Red Ale (hibisco e frutas vermelhas)");
  });
}
