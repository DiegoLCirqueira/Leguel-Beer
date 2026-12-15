import { expect, test } from "./support/maior-de-idade";
import { credenciaisDoAdmin, modo } from "./support/supabase-local";

test.describe("Painel do admin", () => {
  test.skip(modo === "pular", "precisa do Supabase local e da conta admin do seed");

  for (const largura of [360, 390]) {
    test(`as abas mostram o rótulo inteiro e o resumo não rola de lado em ${largura}px`, async ({
      page,
    }) => {
      const admin = credenciaisDoAdmin();
      if (!admin) {
        if (process.env.CI) throw new Error("CI sem a conta admin do seed");
        test.skip(true, "precisa da conta admin do seed (ADMIN_EMAIL e ADMIN_SEED_PASSWORD)");
        return;
      }
      await page.setViewportSize({ width: largura, height: 844 });
      await page.goto("/entrar?retorno=%2Fadmin");
      await page.getByLabel("E-mail").fill(admin.email);
      await page.getByLabel("Senha", { exact: true }).fill(admin.senha);
      await page.getByRole("button", { name: "Entrar", exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: "Painel" })).toBeVisible();

      const nav = page.getByRole("navigation", { name: "Painel do admin" });
      for (const rotulo of ["Resumo", "Produtos", "Estoque", "Pedidos"]) {
        const texto = nav.getByText(rotulo, { exact: true });
        const cortado = await texto.evaluate(
          (el) =>
            el.scrollWidth > el.clientWidth || getComputedStyle(el).textOverflow === "ellipsis",
        );
        expect(cortado, `a aba ${rotulo} está cortada`).toBe(false);
      }
      const sobra = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(sobra).toBeLessThanOrEqual(0);
      await expect(page.getByRole("link", { name: /Configurações de entrega/ })).toBeVisible();

      // As listas do Resumo (spec admin.md): Produtos com ajuste rápido e menu, e Pedidos recentes.
      await expect(page.getByRole("heading", { level: 2, name: "Produtos" })).toBeVisible();
      await expect(page.getByRole("heading", { level: 2, name: "Pedidos recentes" })).toBeVisible();
      await expect(page.getByRole("link", { name: /Novo produto/ })).toBeVisible();
      const menu = page.locator("summary[aria-label^='Abrir o menu de']").first();
      await menu.click();
      await expect(page.getByRole("link", { name: "Histórico de estoque" }).first()).toBeVisible();
      const sobraComMenu = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(sobraComMenu).toBeLessThanOrEqual(0);
      await page
        .getByRole("link", { name: /^Registrar perda de 1 unidade/ })
        .first()
        .click();
      await expect(page.locator("#tipo-do-ajuste")).toHaveValue("perda");
      await expect(page.getByLabel("Quantidade")).toHaveValue("1");
    });
  }
});
