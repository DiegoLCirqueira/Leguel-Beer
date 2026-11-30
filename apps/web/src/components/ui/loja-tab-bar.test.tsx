import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const caminho = vi.hoisted(() => ({ atual: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => caminho.atual }));

import { LojaTabBar } from "./loja-tab-bar";

describe("LojaTabBar", () => {
  beforeEach(() => {
    caminho.atual = "/";
  });

  it("mostra as quatro abas com rótulo, na ordem e com o destino de cada uma", () => {
    render(<LojaTabBar />);

    const barra = screen.getByRole("navigation", { name: "Principal" });
    const abas = within(barra).getAllByRole("link");
    expect(abas.map((aba) => aba.textContent)).toEqual([
      "Geladeira",
      "Início",
      "Produto",
      "Finalizar pedido",
    ]);
    expect(abas.map((aba) => aba.getAttribute("href"))).toEqual([
      "/geladeira",
      "/",
      "/catalogo",
      "/checkout",
    ]);
  });

  it.each([
    ["/", "Início"],
    ["/catalogo", "Produto"],
    ["/catalogo?categoria=ipa", "Produto"],
    ["/catalogo/mare-alta", "Produto"],
    ["/geladeira", "Geladeira"],
    ["/checkout", "Finalizar pedido"],
    ["/checkout/entrega", "Finalizar pedido"],
    ["/conta", ""],
  ])("em %s marca só a aba %s como atual", (rota, nome) => {
    caminho.atual = rota.split("?")[0] ?? rota;

    render(<LojaTabBar />);

    const atuais = screen.getAllByRole("link").filter((a) => a.getAttribute("aria-current"));
    expect(atuais.map((a) => a.textContent)).toEqual(nome ? [nome] : []);
    if (nome) expect(atuais[0]).toHaveAttribute("aria-current", "page");
  });

  it("a aba Produto mostra a garrafa quando ativa e os quatro quadrados quando inativa", () => {
    caminho.atual = "/catalogo/mare-alta";
    const { unmount } = render(<LojaTabBar />);
    expect(screen.getByRole("link", { name: "Produto" }).querySelector("svg")).toHaveClass(
      "lucide-bottle-wine",
    );
    unmount();

    caminho.atual = "/";
    render(<LojaTabBar />);

    expect(screen.getByRole("link", { name: "Produto" }).querySelector("svg")).toHaveClass(
      "lucide-layout-grid",
    );
  });
});
