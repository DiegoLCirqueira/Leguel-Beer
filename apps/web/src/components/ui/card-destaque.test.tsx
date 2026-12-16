import type { CervejaCard } from "@leguele/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CardDestaque } from "./card-destaque";

const cerveja = (extra: Partial<CervejaCard> = {}): CervejaCard => ({
  id: "1",
  slug: "mare-alta",
  nome: "Maré Alta",
  estilo: "American IPA",
  categoria: { slug: "ipa", nome: "IPAs", ordem: 1 },
  teorAlcoolico: 6.5,
  ibu: 55,
  volumeMl: 500,
  precoCentavos: 3200,
  destaque: true,
  quantidadeDisponivel: 5,
  esgotada: false,
  imagemUrl: null,
  cadastradaEm: "2026-10-01T10:00:00.000Z",
  ...extra,
});

describe("CardDestaque", () => {
  it("as folhagens decorativas são fundo em CSS, não três <img> por card", () => {
    const { container } = render(<CardDestaque cerveja={cerveja()} />);

    const imagens = [...container.querySelectorAll("img")].map((i) => i.getAttribute("src") ?? "");
    expect(imagens.filter((src) => src.includes("folhagem"))).toEqual([]);
    const fundos = [...container.querySelectorAll<HTMLElement>("[aria-hidden='true']")].map(
      (e) => e.style.backgroundImage,
    );
    expect(fundos.some((f) => f.includes("folhagem-base-esquerda"))).toBe(true);
    // Variantes de 128 px (~5 KB cada): o CSS não passa pelo otimizador, e o original pesa ~25 KB.
    expect(fundos.join(" ").match(/folhagem-[a-z-]+\.webp/g)).toEqual([
      "folhagem-topo-direita-p.webp",
      "folhagem-base-esquerda-p.webp",
      "folhagem-base-direita-p.webp",
    ]);
  });

  it("o nome leva à página da cerveja e o link cobre o card inteiro", () => {
    render(<CardDestaque cerveja={cerveja()} />);

    const link = screen.getByRole("link", { name: "Maré Alta" });
    expect(link).toHaveAttribute("href", "/catalogo/mare-alta");
    expect(link).toHaveClass("after:absolute", "after:inset-0");
  });

  it("o '+' adiciona e dá o retorno do toque: o pulso liga ao clicar e desliga sozinho", async () => {
    const aoAdicionar = vi.fn();
    render(<CardDestaque cerveja={cerveja()} aoAdicionar={aoAdicionar} />);
    const mais = screen.getByRole("button", { name: "Adicionar Maré Alta" });
    expect(mais).not.toHaveAttribute("data-pulso");

    await userEvent.click(mais);

    expect(aoAdicionar).toHaveBeenCalledOnce();
    expect(mais).toHaveAttribute("data-pulso", "true");
    await vi.waitFor(() => expect(mais).not.toHaveAttribute("data-pulso"), { timeout: 1500 });
  });

  it("esgotada mostra o selo e o '+' fica desabilitado", () => {
    render(<CardDestaque cerveja={cerveja({ esgotada: true })} aoAdicionar={vi.fn()} />);

    expect(screen.getByText("Esgotado")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Adicionar Maré Alta" })).toBeDisabled();
  });
});
