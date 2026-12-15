import { expect, test } from "./support/maior-de-idade";
import { inserirEndereco } from "./support/enderecos-banco";
import { criarContaConfirmada, emailUnico, modo } from "./support/supabase-local";

const apiUrl = process.env.API_URL ?? "http://localhost:3333";

test.describe("Geladeira com conta e endereço padrão", () => {
  test.skip(modo === "pular", "precisa do Supabase local");
  test.beforeEach(() => {
    if (modo === "falhar") throw new Error("CI sem Supabase local para testar o laço do frete");
  });

  test("abrir a Geladeira não entra em laço de cotação: poucos POSTs em 3 s", async ({ page }) => {
    const cerveja = await (await page.request.get(`${apiUrl}/catalogo/mare-alta`)).json();
    const email = emailUnico("laco-frete");
    const senha = "senha-segura-123";
    await criarContaConfirmada(email, senha);
    await page.goto("/entrar?retorno=%2Fconta%2Fenderecos");
    await page.getByLabel("E-mail").fill(email);
    await page.getByLabel("Senha", { exact: true }).fill(senha);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(page).toHaveURL(/\/conta\/enderecos$/);
    const token = (await page.context().cookies()).find((c) => c.name === "lb_acesso")?.value;
    const envio = await page.request.put(`${apiUrl}/me/geladeira`, {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        itens: [
          { cervejaId: cerveja.id, quantidade: 1, precoVistoCentavos: cerveja.precoCentavos },
        ],
      },
    });
    expect(envio.ok()).toBe(true);
    inserirEndereco(email, { distanciaMetros: 5200 });

    let posts = 0;
    page.on("request", (r) => {
      if (r.method() === "POST" && new URL(r.url()).pathname === "/geladeira") posts += 1;
    });
    await page.goto("/geladeira");
    await page.waitForTimeout(3000);

    expect(posts, "POSTs de Server Action em /geladeira").toBeLessThanOrEqual(3);
  });
});
