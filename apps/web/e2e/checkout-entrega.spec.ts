import { expect, test } from "./support/maior-de-idade";
import { inserirEndereco } from "./support/enderecos-banco";
import { guardarEstoque } from "./support/estoque-banco";
import { criarContaConfirmada, emailUnico, modo } from "./support/supabase-local";

const apiUrl = process.env.API_URL ?? "http://localhost:3333";

test.describe("Finalizar pedido", () => {
  // Cada pedido pago tira unidades do estoque: o afterAll devolve o que havia, mesmo se um teste falhar.
  let restaurarEstoque: (() => void) | undefined;
  test.beforeAll(() => {
    if (modo === "pular") return;
    restaurarEstoque = guardarEstoque(["mare-alta"]);
  });
  test.afterAll(() => restaurarEstoque?.());

  test.skip(modo === "pular", "precisa do Supabase local");
  test.beforeEach(() => {
    if (modo === "falhar") throw new Error("CI sem Supabase local para testar o checkout");
  });

  test("convidado vai a entrar e volta ao checkout", async ({ page }) => {
    await page.goto("/checkout");

    await expect(page).toHaveURL(/\/entrar\?retorno=%2Fcheckout$/);
  });

  test("com a Geladeira vazia, o checkout leva à Geladeira (360x640)", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    const email = emailUnico("checkout-vazio");
    const senha = "senha-segura-123";
    await criarContaConfirmada(email, senha);
    await page.goto("/entrar?retorno=%2Fcheckout");
    await page.getByLabel("E-mail").fill(email);
    await page.getByLabel("Senha", { exact: true }).fill(senha);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();

    await expect(page).toHaveURL(/\/geladeira$/);
    await expect(page.getByRole("heading", { name: "Geladeira", level: 1 })).toBeAttached();
    const sobra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(sobra).toBeLessThanOrEqual(0);
  });

  /** Conta nova, logada, com a Geladeira da conta já cheia (2 Maré Alta) e os endereços pedidos. */
  async function prepararCliente(
    page: import("@playwright/test").Page,
    apelido: string,
    enderecos: Parameters<typeof inserirEndereco>[1][],
  ) {
    const mare = await (await page.request.get(`${apiUrl}/catalogo/mare-alta`)).json();
    const email = emailUnico(apelido);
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
        itens: [{ cervejaId: mare.id, quantidade: 2, precoVistoCentavos: mare.precoCentavos }],
      },
    });
    expect(envio.ok()).toBe(true);
    for (const e of enderecos) inserirEndereco(email, e);
    return { email, token: token! };
  }

  test("vê o frete do endereço e o endereço fora da área trava o Finalizar pedido", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await prepararCliente(page, "checkout", [
      { apelido: "Casa", padrao: true, distanciaMetros: 5200 },
      { apelido: "Trabalho", padrao: false, distanciaMetros: 30000 },
    ]);

    await page.goto("/checkout");

    await expect(page.getByRole("radio", { name: /Casa/ })).toBeChecked();
    await expect(page.getByText("R$ 13,00").first()).toBeVisible();
    await expect(page.getByRole("button", { name: /Finalizar pedido/ })).toBeEnabled();

    await page.getByRole("radio", { name: /Trabalho/ }).check();

    await expect(page.getByText("Ainda não entregamos neste endereço").first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Alterar endereço" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Finalizar pedido/ })).toBeDisabled();

    await page.getByRole("radio", { name: /Retirada/ }).check();
    await expect(page.getByRole("button", { name: /Finalizar pedido/ })).toBeEnabled();
  });

  test("Finalizar pedido com entrega e Pix cria o pedido, confirma o pagamento e abre Pagamento confirmado (360x640)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    const { token } = await prepararCliente(page, "checkout-fluxo", [
      { apelido: "Casa", padrao: true, distanciaMetros: 5200 },
    ]);
    await page.goto("/checkout");
    await page.getByText("Aprovação na hora").click();
    await expect(page.getByRole("radio", { name: /Pix/ })).toBeChecked();
    await expect(page.getByText("R$ 13,00").first()).toBeVisible();
    const sobra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(sobra).toBeLessThanOrEqual(0);

    await page.getByRole("button", { name: /Finalizar pedido/ }).click();

    await expect(page).toHaveURL(/\/pedido\/[0-9a-f-]{36}\/confirmado$/);
    await expect(
      page.getByRole("heading", { name: "Pagamento confirmado", level: 1 }),
    ).toBeVisible();
    await expect(page.getByText(/^#LB\d{6}$/)).toBeVisible();
    await expect(page.getByText(/final \d{4}|cvv/i)).toHaveCount(0);
    const id = page.url().split("/")[4];
    const pedido = await (
      await page.request.get(`${apiUrl}/me/pedidos/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
    ).json();
    expect(pedido).toMatchObject({ status: "pago", pagamento: { tipo: "pix" } });
  });

  test("Retirada: finaliza sem endereço e com frete zero", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const { token } = await prepararCliente(page, "checkout-retirada", []);
    await page.goto("/checkout");

    await page.getByRole("radio", { name: /Retirada/ }).check();
    await expect(page.getByText("Retirada · Grátis")).toBeVisible();
    await page.getByRole("button", { name: /Finalizar pedido/ }).click();

    await expect(page).toHaveURL(/\/pedido\/[0-9a-f-]{36}\/confirmado$/);
    const id = page.url().split("/")[4];
    const pedido = await (
      await page.request.get(`${apiUrl}/me/pedidos/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
    ).json();
    expect(pedido).toMatchObject({ status: "pago", modo: "retirada", freteCentavos: 0 });
  });

  test("em 195x422 (zoom de 200%) a página não rola na horizontal e o botão Finalizar pedido é alcançável", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 195, height: 422 });
    await prepararCliente(page, "checkout-zoom", [
      { apelido: "Casa", padrao: true, distanciaMetros: 5200 },
    ]);

    await page.goto("/checkout");
    await expect(page.getByText("R$ 13,00").first()).toBeVisible();

    const excesso = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(excesso).toBeLessThanOrEqual(0);
    await page.getByRole("button", { name: /Finalizar pedido/ }).scrollIntoViewIfNeeded();
    await expect(page.getByRole("button", { name: /Finalizar pedido/ })).toBeInViewport();
  });

  test("/checkout/pagamento não existe mais: leva à página única", async ({ page }) => {
    await prepararCliente(page, "checkout-antiga", []);

    await page.goto("/checkout/pagamento");

    await expect(page).toHaveURL(/\/checkout$/);
  });
});
