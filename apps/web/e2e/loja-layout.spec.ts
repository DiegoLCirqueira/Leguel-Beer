import { expect, test } from "./support/maior-de-idade";

import { aguardarRevelacao } from "./support/revelacao";
test.use({ isMobile: false, hasTouch: false, viewport: { width: 390, height: 844 } });

test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies([
    { name: "leguele_convidado", value: "1", url: baseURL ?? "http://localhost:3000" },
  ]);
});

test("a home tem a Geladeira e o contador na barra inferior flutuante, fixa, sem rodapé, e o conteúdo acima da barra no fim", async ({
  page,
}) => {
  await page.goto("/");
  await aguardarRevelacao(page);

  await expect(page.getByRole("link", { name: "Geladeira, vazia" })).toBeVisible();
  const barra = page.getByRole("navigation", { name: "Principal" });
  await expect(barra).toBeVisible();
  await expect(barra.getByRole("link", { name: "Início" })).toHaveAttribute("aria-current", "page");
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const caixaBarra = await barra.boundingBox();
  const caixaConteudo = await page.getByRole("main").boundingBox();

  expect(caixaBarra).not.toBeNull();
  expect((caixaBarra?.y ?? 0) + (caixaBarra?.height ?? 0)).toBeCloseTo(844, 0);
  await expect(page.getByRole("contentinfo")).toHaveCount(0);
  expect((caixaConteudo?.y ?? 0) + (caixaConteudo?.height ?? 0)).toBeLessThanOrEqual(
    (caixaBarra?.y ?? 0) + 0.01,
  );
  for (const aba of await barra.getByRole("link").all()) {
    const caixa = await aba.boundingBox();
    expect(caixa?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect(caixa?.width ?? 0).toBeGreaterThanOrEqual(44);
  }
});

for (const caminho of ["/", "/catalogo", "/entregas"]) {
  test(`${caminho} não tem rodapé`, async ({ page }) => {
    await page.goto(caminho);

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("contentinfo")).toHaveCount(0);
  });
}

test("as telas de acesso não têm a barra da loja", async ({ page }) => {
  await page.goto("/entrar");

  await expect(page.getByRole("navigation", { name: "Principal" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Geladeira, / })).toHaveCount(0);
});

for (const medida of [
  { width: 360, height: 600 },
  { width: 195, height: 422 },
]) {
  test(`em ${medida.width}x${medida.height}, a barra mostra todos os rótulos inteiros e não corta nenhum alvo`, async ({
    page,
  }) => {
    await page.setViewportSize(medida);
    await page.goto("/");
    await aguardarRevelacao(page);
    const barra = page.getByRole("navigation", { name: "Principal" });

    const rotulos = await barra.locator("a span").evaluateAll((spans) =>
      spans.map((s) => ({
        texto: s.textContent,
        cortado: s.scrollWidth > s.clientWidth,
        direita: s.getBoundingClientRect().right,
      })),
    );

    for (const rotulo of rotulos) {
      expect(rotulo.cortado, `rótulo ${rotulo.texto} cortado`).toBe(false);
      expect(rotulo.direita, `rótulo ${rotulo.texto} fora da tela`).toBeLessThanOrEqual(
        medida.width,
      );
    }
    for (const aba of await barra.getByRole("link").all()) {
      const caixa = await aba.boundingBox();
      expect(caixa?.height ?? 0).toBeGreaterThanOrEqual(44);
    }
    const excesso = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(excesso).toBeLessThanOrEqual(0);
  });
}

for (const medida of [
  { width: 667, height: 375 },
  { width: 195, height: 422 },
]) {
  test(`em ${medida.width}x${medida.height}, ao rolar até o fim nenhum controle fica atrás da barra`, async ({
    page,
  }) => {
    await page.setViewportSize(medida);
    await page.goto("/");
    await aguardarRevelacao(page);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const barra = await page.getByRole("navigation", { name: "Principal" }).boundingBox();

    const controles = page.locator("main a, main button");
    for (const controle of await controles.all()) {
      const caixa = await controle.boundingBox();
      expect((caixa?.y ?? 0) + (caixa?.height ?? 0), "base do controle").toBeLessThanOrEqual(
        (barra?.y ?? 0) + 1,
      );
    }
  });
}

test("a altura do cabeçalho é a que a Geladeira desconta (--altura-header-loja)", async ({
  page,
}) => {
  await page.goto("/");
  await aguardarRevelacao(page);

  const medidas = await page.evaluate(() => {
    const variavel = getComputedStyle(document.querySelector("header")!.parentElement!)
      .getPropertyValue("--altura-header-loja")
      .trim();
    return {
      cabecalho: document.querySelector("header")!.getBoundingClientRect().height,
      variavel: parseFloat(variavel),
    };
  });

  expect(medidas.variavel).toBeGreaterThan(0);
  expect(medidas.cabecalho).toBeCloseTo(medidas.variavel, 0);
});

test("a barra tem três abas em pílula, sem Finalizar pedido, e o topo não tem a Geladeira", async ({
  page,
}) => {
  await page.goto("/");
  await aguardarRevelacao(page);

  const barra = page.getByRole("navigation", { name: "Principal" });
  await expect(barra.getByRole("link")).toHaveText(["Início", "Produtos", "Geladeira"]);
  await expect(page.getByRole("link", { name: /Finalizar pedido/ })).toHaveCount(0);
  await expect(page.locator("header").getByRole("link", { name: /Geladeira/ })).toHaveCount(0);
  const lista = (await barra.locator("ul").boundingBox())!;
  expect(lista.x).toBeGreaterThan(4);
  expect(lista.x + lista.width).toBeLessThan(390 - 4);
});
