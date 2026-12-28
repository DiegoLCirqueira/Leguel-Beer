import type { Page } from "@playwright/test";
import { expect, test } from "./support/maior-de-idade";
import {
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
  criarContaConfirmada,
  emailUnico,
  modo,
} from "./support/supabase-local";

const SENHA_ANTIGA = "senha-antiga-123";
const SENHA_NOVA = "senha-nova-456";

test.skip(modo === "pular", "precisa do Supabase local (SUPABASE_URL e SUPABASE_ANON_KEY)");
test.beforeEach(() => {
  if (modo === "falhar") {
    throw new Error("CI sem Supabase local: faltam SUPABASE_URL e SUPABASE_ANON_KEY no job de E2E");
  }
});
test.use({ viewport: { width: 360, height: 780 } });

async function entrarCom(page: Page, email: string, senha: string) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
}

async function trocar(page: Page, atual: string, nova: string) {
  await page.getByLabel("Senha atual").fill(atual);
  await page.getByLabel("Nova senha", { exact: true }).fill(nova);
  await page.getByLabel("Confirmar nova senha").fill(nova);
  await page.getByRole("button", { name: "Salvar nova senha" }).click();
}

test("trocar a senha pela Conta: recusa a atual errada, mantém a sessão, encerra a outra e a antiga deixa de valer", async ({
  page,
  browser,
  baseURL,
}) => {
  const origem = baseURL ?? "http://localhost:3000";
  const email = emailUnico();
  await criarContaConfirmada(email, SENHA_ANTIGA);
  const outro = await browser.newContext({ baseURL: origem });
  await outro.addCookies([{ name: "leguele_maioridade", value: String(Date.now()), url: origem }]);
  const paginaOutra = await outro.newPage();
  await entrarCom(paginaOutra, email, SENHA_ANTIGA);
  await paginaOutra.waitForURL((url) => !url.pathname.startsWith("/entrar"));
  const renovacaoOutra = (await outro.cookies()).find((c) => c.name === "lb_renovacao")?.value;
  await entrarCom(page, email, SENHA_ANTIGA);
  await page.waitForURL((url) => !url.pathname.startsWith("/entrar"));

  await page.goto("/conta");
  await page.getByRole("link", { name: "Segurança" }).click();
  await trocar(page, "senha-errada-000", SENHA_NOVA);
  await expect(page.getByText("Senha atual incorreta.")).toBeVisible();

  await trocar(page, SENHA_ANTIGA, SENHA_NOVA);
  await expect(page.getByRole("status").filter({ hasText: "Senha alterada." })).toBeVisible();
  await expect(page.getByLabel("Senha atual")).toHaveValue("");
  await page.goto("/conta");
  await expect(page).toHaveURL(/\/conta$/);

  const tentativa = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
    method: "POST",
    headers: { apikey: SUPABASE_ANON_KEY ?? "", "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: renovacaoOutra }),
  });
  expect(tentativa.ok, "a outra sessão não pode mais ser renovada").toBe(false);

  await page.context().clearCookies();
  await page
    .context()
    .addCookies([{ name: "leguele_maioridade", value: String(Date.now()), url: origem }]);
  await entrarCom(page, email, SENHA_ANTIGA);
  await expect(page.getByText("E-mail ou senha inválidos")).toBeVisible();
  await entrarCom(page, email, SENHA_NOVA);
  await expect(page).toHaveURL(/\/$/);
  await outro.close();
});

test("Suporte pela Conta mostra o e-mail como link; sem sessão pede para entrar", async ({
  page,
}) => {
  await page.goto("/conta/suporte");
  await expect(page).toHaveURL(/\/entrar\?retorno=%2Fconta%2Fsuporte$/);

  const email = emailUnico();
  await criarContaConfirmada(email, SENHA_ANTIGA);
  // Entra na própria tela para onde foi levada, que guarda a volta ao Suporte.
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(SENHA_ANTIGA);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/conta\/suporte$/);
  await expect(page.getByRole("link", { name: /@gmail\.com/ })).toHaveAttribute(
    "href",
    "mailto:diegopantanalstudio@gmail.com",
  );
});
