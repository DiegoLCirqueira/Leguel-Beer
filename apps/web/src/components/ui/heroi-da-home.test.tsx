import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HeroiDaHome } from "./heroi-da-home";

describe("HeroiDaHome", () => {
  it("mostra o selo, o título, o texto de apoio e o botão que abre a Geladeira", () => {
    render(<HeroiDaHome />);

    expect(screen.getByText("Cervejas artesanais")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Sabor de verdade em cada gole!" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Cervejas artesanais feitas com os melhores ingredientes e muito mais sabor.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Montar minha Geladeira" })).toHaveAttribute(
      "href",
      "/geladeira",
    );
  });

  it("a arte é decorativa (alt vazio) e não entra na leitura", () => {
    const { container } = render(<HeroiDaHome />);

    const imagens = container.querySelectorAll("img");
    expect(imagens.length).toBeGreaterThan(0);
    imagens.forEach((imagem) => expect(imagem).toHaveAttribute("alt", ""));
  });

  it("mostra as três garrafas oficiais (Jaraguá, Carnaval e Cajupá), nessa ordem, e não a arte genérica", () => {
    const { container } = render(<HeroiDaHome />);

    const origens = [...container.querySelectorAll("img")].map((imagem) =>
      decodeURIComponent(imagem.getAttribute("src") ?? ""),
    );
    const garrafas = origens.filter((origem) => origem.includes("/cervejas/"));
    expect(garrafas).toHaveLength(3);
    expect(garrafas[0]).toContain("/cervejas/jaragua-hazy-ipa.webp");
    expect(garrafas[1]).toContain("/cervejas/leguele-carnaval.webp");
    expect(garrafas[2]).toContain("/cervejas/cajupa-sour.webp");
    expect(origens.some((origem) => origem.includes("/home/heroi.webp"))).toBe(false);
  });

  it("todas as imagens da dobra carregam já (nenhuma preguiçosa), inclusive o fundo, que é o maior item da home", () => {
    const { container } = render(<HeroiDaHome />);

    const imagens = [...container.querySelectorAll("img")];
    expect(imagens).toHaveLength(5);
    for (const img of imagens) {
      expect(img.getAttribute("loading")).not.toBe("lazy");
      expect(img.getAttribute("fetchpriority")).toBe("high");
    }
  });
});
