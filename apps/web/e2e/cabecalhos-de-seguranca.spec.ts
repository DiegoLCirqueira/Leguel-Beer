import { expect, test } from "./support/maior-de-idade";

test.describe("Cabeçalhos de segurança", () => {
  test("a resposta traz os cabeçalhos e não anuncia o framework", async ({ page }) => {
    const resposta = await page.goto("/catalogo");
    const h = resposta?.headers() ?? {};

    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["permissions-policy"]).toContain("camera=()");
    expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(h["x-powered-by"]).toBeUndefined();
  });

  test("a CSP não bloqueia nada nas telas públicas (sem violações no console)", async ({
    page,
  }) => {
    const violacoes: string[] = [];
    page.on("console", (m) => {
      if (/content security policy/i.test(m.text())) violacoes.push(m.text());
    });
    for (const rota of ["/", "/catalogo", "/geladeira", "/entregas", "/entrar", "/criar-conta"]) {
      await page.goto(rota);
      await page.waitForLoadState("networkidle");
    }
    expect(violacoes).toEqual([]);
  });
});
