import type { CervejaCard } from "@leguele/shared";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { ItemLocal } from "@/lib/geladeira/estado";
import { MolduraDaGeladeira } from "./moldura-da-geladeira";

const cerveja = (id: string, nome: string, slug: string, ordem: number): CervejaCard => ({
  id,
  slug: id,
  nome,
  estilo: "Estilo",
  categoria: { slug, nome: slug, ordem },
  teorAlcoolico: 5,
  ibu: 20,
  volumeMl: 500,
  precoCentavos: 3200,
  destaque: false,
  quantidadeDisponivel: 20,
  esgotada: false,
  imagemUrl: null,
  cadastradaEm: "2026-10-01T10:00:00.000Z",
});

// Camada nítida deslocada: "<x> <y> 0 <cor>" (desfoque zero).
const EXTRUSAO = /^-?[\d.]+(px|em|cqw)\s+-?[\d.]+(px|em|cqw)\s+0(px|em|cqw)?\s/;

describe("MolduraDaGeladeira", () => {
  it("tem uma prateleira por categoria, de cima para baixo: IPA, Frutas, Malt e Lager", () => {
    render(<MolduraDaGeladeira itens={[]} />);

    const nomes = screen.getAllByRole("region").map((r) => r.getAttribute("aria-label"));
    expect(nomes).toEqual(["IPA", "Frutas", "Malt", "Lager"]);
  });

  it("põe cada cerveja na prateleira da sua categoria; as outras ficam vazias", () => {
    const itens: ItemLocal[] = [
      { cerveja: cerveja("cupuacu", "Cupuaçu Ale", "frutas", 2), quantidade: 3 },
    ];
    render(<MolduraDaGeladeira itens={itens} />);

    const frutas = screen.getByRole("region", { name: "Frutas" });
    expect(within(frutas).getByText(/^Cupuaçu Ale, 3 unidades/)).toBeInTheDocument();
    expect(within(frutas).getAllByRole("button", { name: "Adicionar Frutas" })).toHaveLength(1);
    const lager = screen.getByRole("region", { name: "Lager" });
    expect(within(lager).getAllByRole("button", { name: "Adicionar Lager" })).toHaveLength(1);
  });

  it("o letreiro tem profundidade: camadas nítidas deslocadas (extrusão) por baixo do brilho", () => {
    render(<MolduraDaGeladeira itens={[]} />);

    const sombra = screen.getByText("Leguelé Beer").style.textShadow;
    const camadas = sombra.split(/,(?![^(]*\))/).map((c) => c.trim());
    expect(camadas.length).toBeGreaterThanOrEqual(5);
    // Extrusão: pelo menos 2 camadas com deslocamento e sem desfoque (nítidas).
    expect(camadas.filter((c) => EXTRUSAO.test(c)).length).toBeGreaterThanOrEqual(2);
  });

  it("mostra 'Leguelé Beer' na base da moldura, como texto decorativo que o leitor de tela ignora", () => {
    render(<MolduraDaGeladeira itens={[]} />);

    const nome = screen.getByText("Leguelé Beer");
    expect(nome).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("link", { name: /Leguelé Beer/ })).not.toBeInTheDocument();
  });

  it("o letreiro 'Leguelé Beer' brilha como neon verde (halo de texto na cor primária)", () => {
    render(<MolduraDaGeladeira itens={[]} />);

    const estilo = screen.getByText("Leguelé Beer").getAttribute("style") ?? "";
    expect(estilo).toMatch(/text-shadow/);
    expect(estilo).toMatch(/--color-primaria/);
  });

  it("o letreiro segue a perspectiva do painel inferior (inclinação e rotação 3D), no mesmo plano da moldura", () => {
    render(<MolduraDaGeladeira itens={[]} />);

    const estilo = screen.getByText("Leguelé Beer").getAttribute("style") ?? "";
    expect(estilo).toMatch(/perspective\(/);
    expect(estilo).toMatch(/rotateY\(/);
    expect(estilo).toMatch(/skewY\(-/);
  });
});
