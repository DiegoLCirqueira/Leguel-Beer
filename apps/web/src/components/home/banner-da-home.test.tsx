import { render, screen } from "@testing-library/react";
import axe from "axe-core";
import { describe, expect, it } from "vitest";
import { BannerDaHome } from "./banner-da-home";

describe("BannerDaHome", () => {
  it("é um link só, para o catálogo, com nome acessível que diz o que ele faz", () => {
    render(<BannerDaHome />);

    const link = screen.getByRole("link", { name: "Ver o catálogo da Leguelé Beer" });
    expect(link).toHaveAttribute("href", "/catalogo");
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  it("a imagem é a arte do catálogo, com o texto alternativo do link (o link não fica vazio se ela falhar)", () => {
    render(<BannerDaHome />);

    const imagem = screen.getByRole("img", { name: "Ver o catálogo da Leguelé Beer" });
    expect(decodeURIComponent(imagem.getAttribute("src") ?? "")).toContain("/home/banner-catalogo");
  });

  it("reserva a proporção da arte (o layout não pula) e corta em vez de esticar", () => {
    render(<BannerDaHome />);

    const imagem = screen.getByRole("img");
    expect(imagem.className).toMatch(/object-cover/);
    expect(screen.getByRole("link").className).toMatch(/aspect-\[/);
  });

  it("o link tem anel de foco visível e não tem violações do axe", async () => {
    const { container } = render(<BannerDaHome />);

    expect(screen.getByRole("link").className).toMatch(/focus-visible:outline-2/);
    const { violations } = await axe.run(container, {
      rules: { "color-contrast": { enabled: false } },
    });
    expect(violations).toEqual([]);
  });
});
