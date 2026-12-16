import { expect, test } from "./support/maior-de-idade";
import { SUPABASE_URL, credenciaisDoAdmin, modo } from "./support/supabase-local";

const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGD4DwABBAEAHnOcQAAAAABJRU5ErkJggg==",
  "base64",
);

test.describe("Foto da cerveja no Storage do Supabase", () => {
  test.skip(modo === "pular", "precisa do Supabase local e da conta admin do seed");

  test("a prévia do admin carrega a foto do Storage sem violar a CSP", async ({ page }) => {
    const admin = credenciaisDoAdmin();
    if (!admin) {
      if (process.env.CI) throw new Error("CI sem a conta admin do seed");
      test.skip(true, "precisa da conta admin do seed");
      return;
    }
    const violacoes: string[] = [];
    page.on("console", (m) => {
      if (/content security policy/i.test(m.text())) violacoes.push(m.text());
    });
    await page.route("**/storage/v1/object/public/cervejas/**", (rota) =>
      rota.fulfill({ status: 200, contentType: "image/png", body: PNG_1X1 }),
    );

    await page.goto("/entrar?retorno=%2Fadmin%2Fcervejas");
    await page.getByLabel("E-mail").fill(admin.email);
    await page.getByLabel("Senha", { exact: true }).fill(admin.senha);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await page.getByRole("searchbox", { name: "Buscar por nome" }).fill("Maré Alta");
    await page.getByRole("searchbox", { name: "Buscar por nome" }).press("Enter");
    await page.getByRole("main").getByRole("listitem").first().getByRole("link").click();

    // Sem tocar no banco (outros specs leem as cervejas em paralelo): troca o src da prévia por uma
    // URL do Storage, que o navegador só carrega se a CSP permitir a origem.
    const foto = page.getByRole("img", { name: /^Foto de/ });
    await expect(foto).toBeVisible();
    await foto.evaluate((img: HTMLImageElement, url) => {
      img.src = url;
    }, `${SUPABASE_URL}/storage/v1/object/public/cervejas/foto-e2e.png`);
    await expect
      .poll(() => foto.evaluate((i: HTMLImageElement) => i.naturalWidth))
      .toBeGreaterThan(0);
    expect(violacoes).toEqual([]);
  });
});
