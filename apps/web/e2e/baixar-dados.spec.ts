import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "./support/maior-de-idade";
import { inserirEndereco } from "./support/enderecos-banco";
import { criarContaConfirmada, emailUnico, modo } from "./support/supabase-local";

test.describe("Cópia dos dados da conta (LGPD)", () => {
  test.skip(modo === "pular", "precisa do Supabase local");
  test.beforeEach(() => {
    if (modo === "falhar") throw new Error("CI sem Supabase local para baixar os dados");
  });
  test.use({ viewport: { width: 390, height: 844 } });

  const senha = "senha-segura-123";

  async function entrar(page: Page, email: string) {
    await page.goto("/entrar?retorno=%2Fconta");
    await page.getByLabel("E-mail").fill(email);
    await page.getByLabel("Senha", { exact: true }).fill(senha);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(page).toHaveURL(/\/conta$/);
  }

  test("'Baixar meus dados' entrega leguele-meus-dados.json, versão 2, só com a conta logada, sem token", async ({
    page,
  }) => {
    const email = emailUnico("baixar-dados");
    const outra = emailUnico("outra-conta");
    await criarContaConfirmada(email, senha);
    await criarContaConfirmada(outra, senha);
    // A outra conta entra uma vez (o perfil nasce no primeiro acesso), ganha um endereço com apelido
    // único e sai: se a cópia da conta logada vazar dados de outro dono, o teste cai.
    await entrar(page, outra);
    const apelidoDaOutra = `Casa-da-outra-${Date.now()}`;
    inserirEndereco(outra, { apelido: apelidoDaOutra });
    await page.context().clearCookies({ name: /^lb_/ });
    await entrar(page, email);

    const secao = page.getByRole("region", { name: "Cópia dos seus dados" });
    await expect(secao).toBeVisible();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      secao.getByRole("button", { name: "Baixar meus dados" }).click(),
    ]);

    expect(download.suggestedFilename()).toBe("leguele-meus-dados.json");
    const texto = readFileSync((await download.path()) ?? "", "utf8");
    const copia = JSON.parse(texto);
    expect(copia.versao).toBe(2);
    expect(copia.conta.email).toBe(email);
    expect(Array.isArray(copia.enderecos)).toBe(true);
    expect(Array.isArray(copia.pedidos)).toBe(true);
    expect(texto).not.toContain(outra);
    expect(copia.enderecos).toEqual([]); // a logada não tem endereço; o da outra não pode aparecer
    expect(texto).not.toContain(apelidoDaOutra);
    expect(texto).not.toContain("57035000"); // CEP do endereço da outra conta
    expect(texto).not.toMatch(/eyJ[\w-]+\.[\w-]+\./); // nenhum JWT no arquivo
    await expect(secao.getByText("Arquivo baixado.")).toBeVisible();

    const aceita = await page.request.get("/conta/dados/baixar", {
      headers: { "Sec-Fetch-Site": "same-origin" },
    });
    expect(aceita.status()).toBe(200);
    expect(aceita.headers()["content-disposition"]).toContain("leguele-meus-dados.json");
    expect((await aceita.json()).conta.email).toBe(email);

    // Layout, não dado: um erro de largura da tela também derruba este teste, de propósito.
    const sobra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(sobra).toBeLessThanOrEqual(0);
  });

  test("a rota recusa com 403 o pedido de outra origem (Sec-Fetch-Site)", async ({ page }) => {
    const email = emailUnico("baixar-dados-origem");
    await criarContaConfirmada(email, senha);
    await entrar(page, email);

    for (const site of ["cross-site", "same-site", "none"]) {
      const recusada = await page.request.get("/conta/dados/baixar", {
        headers: { "Sec-Fetch-Site": site },
      });
      expect(recusada.status(), `Sec-Fetch-Site: ${site}`).toBe(403);
      expect(await recusada.json()).toEqual({ erro: "origem" });
      expect(recusada.headers()["content-disposition"]).toBeUndefined();
    }
  });

  test("sem sessão o proxy leva a entrar e nenhum dado sai", async ({ page }) => {
    const r = await page.request.get("/conta/dados/baixar", {
      headers: { "Sec-Fetch-Site": "same-origin" },
      maxRedirects: 0,
    });

    expect(r.status()).toBe(307);
    expect(r.headers()["location"]).toContain("/entrar");
    expect(r.headers()["content-disposition"]).toBeUndefined();
  });
});
