import { expect, test } from "./support/maior-de-idade";
import { criarContaConfirmada, emailUnico, modo } from "./support/supabase-local";

test.describe("Conta com e-mail longo", () => {
  test.skip(modo === "pular", "precisa do Supabase local");
  test.beforeEach(() => {
    if (modo === "falhar") throw new Error("CI sem Supabase local para a Conta");
  });

  for (const largura of [320, 360]) {
    test(`/conta em ${largura}px não rola para o lado nem corta o e-mail`, async ({ page }) => {
      await page.setViewportSize({ width: largura, height: 640 });
      const email = emailUnico("cliente-com-um-prefixo-bem-longo-de-proposito");
      const senha = "senha-segura-123";
      await criarContaConfirmada(email, senha);
      await page.goto("/entrar?retorno=%2Fconta");
      await page.getByLabel("E-mail").fill(email);
      await page.getByLabel("Senha", { exact: true }).fill(senha);
      await page.getByRole("button", { name: "Entrar", exact: true }).click();
      await expect(page).toHaveURL(/\/conta$/);

      const sobra = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(sobra).toBeLessThanOrEqual(0);
      const cartao = page.getByRole("region", { name: "Meus dados" });
      const dentro = await cartao.evaluate((c) => {
        const caixa = c.getBoundingClientRect();
        return [...c.querySelectorAll("dd")].every(
          (d) => d.getBoundingClientRect().right <= caixa.right + 0.5,
        );
      });
      expect(dentro).toBe(true);
      // O rótulo "E-mail" cabe numa linha só.
      const alturaDoRotulo = await cartao
        .getByText("E-mail", { exact: true })
        .evaluate((e) => e.getBoundingClientRect().height);
      expect(alturaDoRotulo).toBeLessThan(26);
    });
  }
});
