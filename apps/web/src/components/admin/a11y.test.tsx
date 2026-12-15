import type { PedidoDaFilaDoAdmin } from "@leguele/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/admin/pedidos/actions", () => ({
  carregarMaisFilaAction: vi.fn(),
  avancarPedidoAction: vi.fn(),
  cancelarPedidoAction: vi.fn(),
}));
vi.mock("@/app/admin/estoque/[cervejaId]/actions", () => ({ ajustarEstoqueAction: vi.fn() }));
vi.mock("@/app/admin/cervejas/actions", () => ({
  criarCervejaAction: vi.fn(),
  editarCervejaAction: vi.fn(),
  enviarFotoAction: vi.fn(),
}));
vi.mock("@/app/admin/entrega/actions", () => ({
  salvarEntregaAction: vi.fn(),
  simularEntregaAction: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
  usePathname: () => "/admin",
}));

import { AbasDoAdmin } from "./abas-do-admin";
import { AcoesDoPedidoAdmin } from "./acoes-do-pedido-admin";
import { FilaDePedidos } from "./fila-de-pedidos";
import { FormularioDeAjuste } from "./formulario-de-ajuste";
import { FormularioDeCerveja } from "./formulario-de-cerveja";
import { FormularioDeEntrega } from "./formulario-de-entrega";
import { PedidosRecentes } from "./pedidos-recentes";
import { ProdutosDoResumo } from "./produtos-do-resumo";
import { SimuladorDeFrete } from "./simulador-de-frete";

// O contraste depende das cores finais do tema e é conferido à parte; o axe cuida do resto.
const semContraste = { rules: { "color-contrast": { enabled: false } } };
const violacoes = async (container: HTMLElement) =>
  (await axe.run(container, semContraste)).violations.map((v) => `${v.id}: ${v.help}`);

const pedido = (n: number): PedidoDaFilaDoAdmin => ({
  id: `p-${n}`,
  numero: `#LB000${n}`,
  status: "pago",
  criadoEm: "2026-12-10T15:42:00.000Z",
  totalCentavos: 8990,
  bairro: "Farol",
});
const entrega = {
  origem: { cep: "57035000", rua: "Rua A", numero: "10", bairro: "Centro", cidade: "Maceió" },
  taxaBaseCentavos: 500,
  valorPorKmCentavos: 150,
  raioMaximoKm: 20,
  freteGratisMinimoCentavos: 15000,
};

describe("acessibilidade do admin (axe)", () => {
  it("abas do Painel", async () => {
    const { container } = render(<AbasDoAdmin />);
    expect(await violacoes(container)).toEqual([]);
  });

  it("Produtos e Pedidos recentes do Resumo", async () => {
    const { container } = render(
      <>
        <ProdutosDoResumo
          linhas={[
            {
              id: "c1",
              nome: "Maré Alta",
              estilo: "IPA",
              volumeMl: 355,
              precoCentavos: 2490,
              imagemUrl: null,
              categoriaSlug: "hop",
              disponivel: 3,
              baixo: true,
            },
          ]}
        />
        <PedidosRecentes pedidos={[pedido(1), pedido(2)]} />
      </>,
    );
    expect(await violacoes(container)).toEqual([]);
  });

  it("fila de pedidos, vazia e com itens", async () => {
    const { container, rerender } = render(
      <FilaDePedidos pedidos={[pedido(1), pedido(2)]} proximoCursor="c" />,
    );
    expect(await violacoes(container)).toEqual([]);
    rerender(<FilaDePedidos status="pago" pedidos={[]} proximoCursor={null} />);
    expect(await violacoes(container)).toEqual([]);
  });

  it("ações do pedido, inclusive o cancelamento com motivo", async () => {
    const { container } = render(<AcoesDoPedidoAdmin id="p-1" status="pago" />);
    expect(await violacoes(container)).toEqual([]);
    await userEvent.click(screen.getByRole("button", { name: "Cancelar pedido" }));
    expect(await violacoes(container)).toEqual([]);
  });

  it("ajuste de estoque", async () => {
    const { container } = render(<FormularioDeAjuste cervejaId="c1" />);
    expect(await violacoes(container)).toEqual([]);
  });

  it("cadastro de produto", async () => {
    const { container } = render(
      <FormularioDeCerveja categorias={[{ slug: "hop", nome: "Hop" }]} />,
    );
    expect(await violacoes(container)).toEqual([]);
  });

  it("configurações de entrega e simulador, com erros de campo à mostra", async () => {
    const { container } = render(
      <>
        <FormularioDeEntrega inicial={entrega} />
        <SimuladorDeFrete />
      </>,
    );
    expect(await violacoes(container)).toEqual([]);
    await userEvent.clear(screen.getByLabelText("Raio máximo (km)"));
    await userEvent.type(screen.getByLabelText("Raio máximo (km)"), "0");
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(await screen.findByText("Informe um raio de 1 a 100 km.")).toBeInTheDocument();
    expect(await violacoes(container)).toEqual([]);
  });
});

describe("teclado no admin", () => {
  it("as abas são links na ordem Resumo, Produtos, Estoque, Pedidos e a atual é anunciada", async () => {
    render(<AbasDoAdmin />);

    await userEvent.tab();
    expect(screen.getByRole("link", { name: "Resumo" })).toHaveFocus();
    expect(screen.getByRole("link", { name: "Resumo" })).toHaveAttribute("aria-current", "page");
    await userEvent.tab();
    expect(screen.getByRole("link", { name: "Produtos" })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("link", { name: "Estoque" })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("link", { name: "Pedidos" })).toHaveFocus();
  });

  it("o formulário de entrega envia com Enter no campo e erra de forma anunciada", async () => {
    render(<FormularioDeEntrega inicial={entrega} />);
    const raio = screen.getByLabelText("Raio máximo (km)");
    await userEvent.clear(raio);
    await userEvent.type(raio, "500{Enter}");

    const erro = await screen.findByText("Informe um raio de 1 a 100 km.");
    expect(raio).toHaveAttribute("aria-invalid", "true");
    expect(raio.getAttribute("aria-describedby")).toBe(erro.id);
  });

  it("o cancelamento do pedido pode ser aberto e fechado só pelo teclado", async () => {
    render(<AcoesDoPedidoAdmin id="p-1" status="pago" />);
    const cancelar = screen.getByRole("button", { name: "Cancelar pedido" });
    cancelar.focus();
    await userEvent.keyboard("{Enter}");

    const voltar = await screen.findByRole("button", { name: "Voltar" });
    voltar.focus();
    await userEvent.keyboard(" ");
    expect(screen.getByRole("button", { name: "Cancelar pedido" })).toBeInTheDocument();
  });

  it("o menu ⋮ dos produtos é um summary com nome próprio, alcançável por Tab (a abertura com Enter é conferida no E2E)", async () => {
    render(
      <ProdutosDoResumo
        linhas={[
          {
            id: "c1",
            nome: "Maré Alta",
            estilo: "IPA",
            volumeMl: 355,
            precoCentavos: 2490,
            imagemUrl: null,
            categoriaSlug: "hop",
            disponivel: 8,
            baixo: false,
          },
        ]}
      />,
    );
    // Ordem de Tab: Ver todos, − , +, menu.
    await userEvent.tab();
    expect(screen.getByRole("link", { name: /Ver todos/ })).toHaveFocus();
    await userEvent.tab();
    expect(
      screen.getByRole("link", { name: "Registrar perda de 1 unidade de Maré Alta" }),
    ).toHaveFocus();
    await userEvent.tab();
    expect(
      screen.getByRole("link", { name: "Registrar entrada de 1 unidade de Maré Alta" }),
    ).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByText("", { selector: "summary" })).toHaveAttribute(
      "aria-label",
      "Abrir o menu de Maré Alta",
    );
  });
});
