import { render, screen } from "@testing-library/react";
import axe from "axe-core";
import { describe, expect, it } from "vitest";
import { BannerDoCatalogo } from "./banner-do-catalogo";

describe("BannerDoCatalogo", () => {
  it("é só arte decorativa: sem link (apontaria para a própria página), sem alt e fora da árvore de acessibilidade", () => {
    const { container } = render(<BannerDoCatalogo />);

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    const imagem = container.querySelector("img");
    expect(imagem).toHaveAttribute("alt", "");
    expect(decodeURIComponent(imagem?.getAttribute("src") ?? "")).toContain(
      "/home/banner-catalogo",
    );
  });

  it("a imagem tem prioridade (é a primeira coisa visual acima da dobra): não carrega em lazy", () => {
    const { container } = render(<BannerDoCatalogo />);

    const imagem = container.querySelector("img");
    expect(imagem).not.toHaveAttribute("loading", "lazy");
  });

  it("reserva a proporção da arte (o layout não pula) e corta em vez de esticar", () => {
    const { container } = render(<BannerDoCatalogo />);

    expect(container.querySelector("img")?.className).toMatch(/object-cover/);
    expect((container.firstElementChild as HTMLElement).className).toMatch(/aspect-\[/);
  });

  it("o corte mostra a tampa da garrafa do meio, o ponto mais alto das três", () => {
    const { container } = render(<BannerDoCatalogo />);

    const posicao = container.querySelector("img")?.className.match(/object-\[50%_(\d+)%\]/);
    // Arte 1080x1350 numa faixa 5:2 (432 px de altura visível); a tampa começa em y = 315.
    const topoVisivel = (1350 - 1080 / 2.5) * (Number(posicao?.[1]) / 100);
    expect(topoVisivel).toBeLessThanOrEqual(300);
  });

  it("não tem violações do axe", async () => {
    const { container } = render(<BannerDoCatalogo />);

    const { violations } = await axe.run(container, {
      rules: { "color-contrast": { enabled: false } },
    });
    expect(violations).toEqual([]);
  });
});
