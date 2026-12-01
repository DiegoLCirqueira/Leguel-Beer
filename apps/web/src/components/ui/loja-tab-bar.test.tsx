import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const caminho = vi.hoisted(() => ({ atual: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => caminho.atual }));

import { LojaTabBar } from "./loja-tab-bar";

describe("LojaTabBar", () => {
  beforeEach(() => {
    caminho.atual = "/";
  });

  it("mostra as três abas com rótulo, na ordem Início, Produtos e Geladeira, cada uma com o seu destino", () => {
    render(<LojaTabBar />);

    const barra = screen.getByRole("navigation", { name: "Principal" });
    const abas = within(barra).getAllByRole("link");
    expect(abas.map((aba) => aba.textContent)).toEqual(["Início", "Produtos", "Geladeira"]);
    expect(abas.map((aba) => aba.getAttribute("href"))).toEqual(["/", "/catalogo", "/geladeira"]);
  });

  it("não tem a aba Finalizar pedido: o pagamento vai pelo Resumo da Geladeira", () => {
    render(<LojaTabBar />);

    expect(screen.queryByRole("link", { name: /Finalizar pedido/ })).not.toBeInTheDocument();
  });

  it("mostra o contador de itens no selo da aba Geladeira, e some com a Geladeira vazia", () => {
    const { rerender } = render(<LojaTabBar count={3} />);
    const geladeira = screen.getByRole("link", { name: "3 cervejas na Geladeira" });
    expect(geladeira).toHaveTextContent("3");

    rerender(<LojaTabBar count={1} />);
    expect(screen.getByRole("link", { name: "1 cerveja na Geladeira" })).toBeInTheDocument();

    rerender(<LojaTabBar count={0} />);
    expect(screen.getByRole("link", { name: "Geladeira, vazia" })).not.toHaveTextContent("0");
  });

  it("a aba ativa tem o fundo lima e as outras não", () => {
    caminho.atual = "/catalogo";
    render(<LojaTabBar />);

    expect(screen.getByRole("link", { name: "Produtos" })).toHaveClass("bg-primaria");
    expect(screen.getByRole("link", { name: "Início" })).not.toHaveClass("bg-primaria");
  });

  it("é uma pílula flutuante, solta das bordas da tela", () => {
    render(<LojaTabBar />);

    const lista = screen.getByRole("navigation", { name: "Principal" }).firstElementChild!;
    expect(lista).toHaveClass("rounded-full", "border-primaria");
  });

  it.each([
    ["/", "Início"],
    ["/catalogo", "Produtos"],
    ["/catalogo?categoria=ipa", "Produtos"],
    ["/catalogo/mare-alta", "Produtos"],
    ["/geladeira", "Geladeira"],
    ["/checkout", "Geladeira"],
    ["/checkout/entrega", "Geladeira"],
    ["/conta", ""],
  ])("em %s marca só a aba %s como atual", (rota, nome) => {
    caminho.atual = rota.split("?")[0] ?? rota;

    render(<LojaTabBar />);

    const atuais = screen.getAllByRole("link").filter((a) => a.getAttribute("aria-current"));
    expect(atuais.map((a) => a.textContent)).toEqual(nome ? [nome] : []);
    if (nome) expect(atuais[0]).toHaveAttribute("aria-current", "page");
  });

  it("a aba Produtos mostra a garrafa quando ativa e os quatro quadrados quando inativa", () => {
    caminho.atual = "/catalogo/mare-alta";
    const { unmount } = render(<LojaTabBar />);
    expect(screen.getByRole("link", { name: "Produtos" }).querySelector("svg")).toHaveClass(
      "lucide-bottle-wine",
    );
    unmount();

    caminho.atual = "/";
    render(<LojaTabBar />);

    expect(screen.getByRole("link", { name: "Produtos" }).querySelector("svg")).toHaveClass(
      "lucide-layout-grid",
    );
  });
});
