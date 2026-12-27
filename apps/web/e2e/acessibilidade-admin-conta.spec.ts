import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import type { Page } from "@playwright/test";
import { expect, test } from "./support/maior-de-idade";
import {
  criarContaConfirmada,
  credenciaisDoAdmin,
  emailUnico,
  modo,
} from "./support/supabase-local";

const fonteDoAxe = readFileSync(
  createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
  "utf8",
);

/** Roda o axe na página real (com contraste) e devolve as violações, uma linha cada. */
async function violacoes(page: Page): Promise<string[]> {
  await page.evaluate(fonteDoAxe);
  const achadas = await page.evaluate(async () => {
    // @ts-expect-error o axe é injetado na página acima
    const r = await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    });
    return r.violations.map(
      (v: { id: string; nodes: { target: unknown[] }[] }) =>
        `${v.id}: ${v.nodes.map((n) => String(n.target)).join(" | ")}`,
    );
  });
  return achadas;
}

test.describe("Acessibilidade do admin e da conta (axe e teclado, 360x640)", () => {
  test.skip(modo === "pular", "precisa do Supabase local");
  test.beforeEach(() => {
    if (modo === "falhar") throw new Error("CI sem Supabase local para a acessibilidade");
  });

  test("admin: as telas não têm violações do axe e o menu ⋮ abre pelo teclado", async ({
    page,
  }) => {
    const admin = credenciaisDoAdmin();
    if (!admin) {
      if (process.env.CI) throw new Error("CI sem a conta admin do seed");
      test.skip(true, "precisa da conta admin do seed (ADMIN_EMAIL e ADMIN_SEED_PASSWORD)");
      return;
    }
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto("/entrar?retorno=%2Fadmin");
    await page.getByLabel("E-mail").fill(admin.email);
    await page.getByLabel("Senha", { exact: true }).fill(admin.senha);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Painel" })).toBeVisible();

    const telas = [
      "/admin",
      "/admin/cervejas",
      "/admin/categorias",
      "/admin/estoque",
      "/admin/pedidos",
      "/admin/entrega",
    ];
    const todas: string[] = [];
    for (const tela of telas) {
      await page.goto(tela);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      for (const v of await violacoes(page)) todas.push(`${tela} → ${v}`);
    }
    expect(todas).toEqual([]);

    // Teclado: o menu ⋮ abre com Enter e o foco continua no summary.
    await page.goto("/admin");
    const menu = page.locator("summary[aria-label^='Abrir o menu de']").first();
    await menu.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("link", { name: "Histórico de estoque" }).first()).toBeVisible();
    await expect(menu).toBeFocused();
  });

  test("conta: as telas não têm violações do axe e o formulário de endereço erra de forma anunciada", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    const email = emailUnico("a11y-conta");
    const senha = "senha-segura-123";
    await criarContaConfirmada(email, senha);
    await page.goto("/entrar?retorno=%2Fconta");
    await page.getByLabel("E-mail").fill(email);
    await page.getByLabel("Senha", { exact: true }).fill(senha);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(page).toHaveURL(/\/conta$/);

    const todas: string[] = [];
    for (const tela of [
      "/conta",
      "/conta/dados-pessoais",
      "/conta/enderecos",
      "/conta/enderecos/novo",
      "/conta/pedidos",
      "/uma-rota-que-nao-existe",
    ]) {
      await page.goto(tela);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      for (const v of await violacoes(page)) todas.push(`${tela} → ${v}`);
    }
    expect(todas).toEqual([]);

    // Teclado: enviar vazio foca o primeiro campo inválido e anuncia o erro.
    await page.goto("/conta/enderecos/novo");
    await page.getByRole("button", { name: "Salvar endereço" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByLabel("CEP")).toBeFocused();
    await expect(page.getByLabel("CEP")).toHaveAttribute("aria-invalid", "true");
  });
});
