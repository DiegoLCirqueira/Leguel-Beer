import { expect, MAIORIDADE_COOKIE, test } from "./support/maior-de-idade";
import { guardarEstoque } from "./support/estoque-banco";
import {
  criarContaConfirmada,
  credenciaisDoAdmin,
  emailUnico,
  modo,
} from "./support/supabase-local";

const apiUrl = process.env.API_URL ?? "http://localhost:3333";

test.describe("Pedidos do admin", () => {
  // Cada pedido pago tira unidades do estoque: o afterAll devolve o que havia, mesmo se um teste falhar.
  let restaurarEstoque: (() => void) | undefined;
  test.beforeAll(() => {
    if (modo === "pular") return;
    restaurarEstoque = guardarEstoque(["mare-alta"]);
  });
  test.afterAll(() => restaurarEstoque?.());

  test.skip(modo === "pular", "precisa do Supabase local e da conta admin do seed");

  test("o admin acha o pedido pago na fila, inicia o preparo e cancela com motivo (360x640)", async ({
    page,
    browser,
    baseURL,
  }) => {
    const admin = credenciaisDoAdmin();
    if (!admin) {
      if (process.env.CI) throw new Error("CI sem a conta admin do seed");
      test.skip(true, "precisa da conta admin do seed (ADMIN_EMAIL e ADMIN_SEED_PASSWORD)");
      return;
    }
    // Cliente: finaliza uma retirada (pedido pago) em outro contexto.
    const clienteCtx = await browser.newContext({ baseURL: baseURL! });
    await clienteCtx.addCookies([
      { name: MAIORIDADE_COOKIE, value: String(Date.now()), url: baseURL! },
    ]);
    const cliente = await clienteCtx.newPage();
    const mare = await (await cliente.request.get(`${apiUrl}/catalogo/mare-alta`)).json();
    const email = emailUnico("pedido-admin");
    await criarContaConfirmada(email, "senha-segura-123");
    await cliente.goto("/entrar?retorno=%2Fconta");
    await cliente.getByLabel("E-mail").fill(email);
    await cliente.getByLabel("Senha", { exact: true }).fill("senha-segura-123");
    await cliente.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(cliente).toHaveURL(/\/conta$/);
    const token = (await clienteCtx.cookies()).find((c) => c.name === "lb_acesso")?.value;
    const envio = await cliente.request.put(`${apiUrl}/me/geladeira`, {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        itens: [{ cervejaId: mare.id, quantidade: 1, precoVistoCentavos: mare.precoCentavos }],
      },
    });
    expect(envio.ok()).toBe(true);
    await cliente.goto("/checkout");
    await cliente.getByRole("radio", { name: /Retirada/ }).check();
    await cliente.getByRole("button", { name: /Finalizar pedido/ }).click();
    await expect(cliente).toHaveURL(/\/pedido\/[0-9a-f-]{36}\/confirmado$/);
    const id = cliente.url().split("/")[4]!;
    await clienteCtx.close();

    // Admin.
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto("/entrar?retorno=%2Fadmin%2Fpedidos");
    await page.getByLabel("E-mail").fill(admin.email);
    await page.getByLabel("Senha", { exact: true }).fill(admin.senha);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/pedidos$/);
    await expect(page.getByRole("heading", { level: 1, name: "Pedidos" })).toBeVisible();

    await page.getByLabel("Filtrar por status").selectOption("pago");
    await expect(page).toHaveURL(/status=pago$/);
    await page.locator(`a[href="/admin/pedidos/${id}"]`).click();
    await expect(page.getByText("Retirada", { exact: true })).toBeVisible();
    const sobra = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(sobra).toBeLessThanOrEqual(0);

    await page.getByRole("button", { name: "Iniciar preparo" }).click();
    await expect(page.getByRole("button", { name: "Saiu para entrega" })).toBeVisible();

    await page.getByRole("button", { name: "Cancelar pedido" }).click();
    await page.getByLabel("Motivo do cancelamento").fill("Teste automatizado");
    await page.getByRole("button", { name: "Confirmar cancelamento" }).click();
    await expect(page.getByText("Motivo do cancelamento: Teste automatizado")).toBeVisible();
    await expect(page.getByRole("main").getByRole("button")).toHaveCount(0);
  });
});
