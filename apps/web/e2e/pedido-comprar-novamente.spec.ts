import { expect, test } from "./support/maior-de-idade";
import { guardarEstoque } from "./support/estoque-banco";
import { psql } from "./support/psql";
import { criarContaConfirmada, emailUnico, modo } from "./support/supabase-local";

const apiUrl = process.env.API_URL ?? "http://localhost:3333";

test.describe("Pedido da conta: confirmado, Meus pedidos, detalhe e Comprar novamente", () => {
  // Cada pedido pago tira unidades do estoque: o afterAll devolve o que havia, mesmo se um teste falhar.
  let restaurarEstoque: (() => void) | undefined;
  test.beforeAll(() => {
    if (modo === "pular") return;
    restaurarEstoque = guardarEstoque(["mare-alta"]);
  });
  test.afterAll(() => restaurarEstoque?.());

  test.skip(modo === "pular", "precisa do Supabase local");
  test.beforeEach(() => {
    if (modo === "falhar") throw new Error("CI sem Supabase local para testar o pedido da conta");
  });
  test.use({ viewport: { width: 390, height: 844 } });

  type Pagina = import("@playwright/test").Page;

  /** Conta nova (e-mail único por execução) com um pedido pago de 2 Maré Alta, por retirada (sem endereço). */
  async function criarPedidoPago(page: Pagina, apelido: string) {
    const mare = await (await page.request.get(`${apiUrl}/catalogo/mare-alta`)).json();
    const email = emailUnico(apelido);
    const senha = "senha-segura-123";
    await criarContaConfirmada(email, senha);
    await page.goto("/entrar?retorno=%2Fconta");
    await page.getByLabel("E-mail").fill(email);
    await page.getByLabel("Senha", { exact: true }).fill(senha);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(page).toHaveURL(/\/conta$/);
    const token = (await page.context().cookies()).find((c) => c.name === "lb_acesso")?.value;
    const cabecalho = { Authorization: `Bearer ${token}` };
    const envio = await page.request.put(`${apiUrl}/me/geladeira`, {
      headers: cabecalho,
      data: {
        itens: [{ cervejaId: mare.id, quantidade: 2, precoVistoCentavos: mare.precoCentavos }],
      },
    });
    expect(envio.ok()).toBe(true);

    // Finalizar pedido (retirada, Pix) -> Pagamento confirmado.
    await page.goto("/checkout");
    await page.getByRole("radio", { name: /Retirada/ }).check();
    await page.getByRole("button", { name: /Finalizar pedido/ }).click();
    await expect(page).toHaveURL(/\/pedido\/[0-9a-f-]{36}\/confirmado$/);
    await expect(
      page.getByRole("heading", { name: "Pagamento confirmado", level: 1 }),
    ).toBeVisible();
    const numero = (await page.getByText(/^#LB\d{6}$/).textContent()) ?? "";
    const id = page.url().split("/")[4]!;
    await expect(page.getByRole("region", { name: "Resumo do pedido" })).toBeVisible();

    return { mare, cabecalho, id, numero };
  }

  test("pedido pago: Pagamento confirmado -> Meus pedidos -> detalhe; entregue ganha Comprar novamente, que soma à Geladeira e Desfazer desfaz", async ({
    page,
  }) => {
    const { mare, cabecalho, id, numero } = await criarPedidoPago(page, "pedido-recompra");

    // Meus pedidos: o pedido está na lista e abre o detalhe.
    await page.getByRole("link", { name: "Meus pedidos" }).click();
    await expect(page).toHaveURL(/\/conta\/pedidos$/);
    await page.getByRole("link", { name: new RegExp(numero) }).click();
    await expect(page).toHaveURL(new RegExp(`/conta/pedidos/${id}$`));
    await expect(page.getByText(numero).first()).toBeVisible();
    await expect(page.getByRole("list", { name: "Andamento do pedido" })).toBeVisible();
    // Pago ainda não ganha Comprar novamente (só entregue ou cancelado).
    await expect(page.getByRole("button", { name: "Comprar novamente" })).toHaveCount(0);

    // O pedido é entregue (a mudança de status é do admin; aqui direto no banco, só deste pedido).
    expect(
      psql(`update orders set status = 'DELIVERED' where id = '${id}' returning id`),
    ).toContain(id);
    await page.reload();
    const comprar = page.getByRole("button", { name: "Comprar novamente" });
    await expect(comprar).toBeVisible();
    // Layout, não dado: um erro de largura da tela também derruba este teste, de propósito.
    const sobra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(sobra).toBeLessThanOrEqual(0);

    const geladeira = async () =>
      ((await (await page.request.get(`${apiUrl}/me/geladeira`, { headers: cabecalho })).json())
        .itens ?? []) as { cerveja: { id: string }; quantidade: number }[];
    await expect.poll(async () => (await geladeira()).length).toBe(0);

    // Comprar novamente soma o pedido à Geladeira e avisa; Desfazer tira de volta.
    await comprar.click();
    await expect(page.getByText("1 item foi para a geladeira")).toBeVisible();
    await expect
      .poll(async () => (await geladeira()).find((i) => i.cerveja.id === mare.id)?.quantidade)
      .toBe(2);

    await page.getByRole("button", { name: "Desfazer" }).click();
    await expect.poll(async () => (await geladeira()).length).toBe(0);
  });
  test("pedido cancelado: o detalhe mostra o cancelamento e oferece Comprar novamente", async ({
    page,
  }) => {
    const { id } = await criarPedidoPago(page, "pedido-cancelado");
    // O cancelamento é do admin/da expiração; aqui direto no banco, só deste pedido.
    expect(
      psql(`update orders set status = 'CANCELLED' where id = '${id}' returning id`),
    ).toContain(id);

    await page.goto(`/conta/pedidos/${id}`);

    await expect(page.getByRole("list", { name: "Andamento do pedido" })).toContainText(
      /cancelad/i,
    );
    await expect(page.getByRole("button", { name: "Comprar novamente" })).toBeVisible();
  });

  test("outra conta não vê o pedido pelo endereço do detalhe (404)", async ({ page, browser }) => {
    const { id, numero } = await criarPedidoPago(page, "pedido-dono");

    // Outra conta, em outro contexto (outros cookies), abre o detalhe do pedido alheio.
    const contexto = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const outra = await contexto.newPage();
    try {
      const email = emailUnico("pedido-intruso");
      const senha = "senha-segura-123";
      await criarContaConfirmada(email, senha);
      await outra.context().addCookies([
        {
          name: "leguele_maioridade",
          value: String(Date.now()),
          url: new URL(page.url()).origin,
        },
      ]);
      await outra.goto(new URL("/entrar?retorno=%2Fconta", page.url()).toString());
      await outra.getByLabel("E-mail").fill(email);
      await outra.getByLabel("Senha", { exact: true }).fill(senha);
      await outra.getByRole("button", { name: "Entrar", exact: true }).click();
      await expect(outra).toHaveURL(/\/conta$/);

      await outra.goto(new URL(`/conta/pedidos/${id}`, page.url()).toString());

      // O status HTTP é 200 (a página já começou a transmitir); o que vale é o conteúdo.
      await expect(outra.getByRole("heading", { name: /Página não encontrada/ })).toBeVisible();
      await expect(outra.getByText(numero)).toHaveCount(0);
      await expect(outra.getByRole("button", { name: "Comprar novamente" })).toHaveCount(0);
    } finally {
      await contexto.close();
    }
  });
});
