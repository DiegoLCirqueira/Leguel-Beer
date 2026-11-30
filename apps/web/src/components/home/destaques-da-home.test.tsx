import type { CervejaCard } from "@leguele/shared";
import { render as renderRtl, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
import { GeladeiraProvider } from "@/components/geladeira/geladeira-provider";
import { DestaquesDaHome } from "./destaques-da-home";

const render = (ui: React.ReactElement) => renderRtl(ui, { wrapper: GeladeiraProvider });

const cerveja = (id: string, nome: string, extra: Partial<CervejaCard> = {}): CervejaCard => ({
  id,
  slug: id,
  nome,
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

describe("DestaquesDaHome", () => {
  it("mostra a seção Destaques da Leguelé com título de nível 2, o link Ver catálogo e um card por destaque, na ordem recebida", () => {
    render(
      <DestaquesDaHome
        itens={[
          cerveja("1", "Maré Alta"),
          cerveja("2", "Porto IPA"),
          cerveja("3", "Cupuaçu Ale", { esgotada: true, quantidadeDisponivel: 0 }),
        ]}
      />,
    );

    const secao = screen.getByRole("region", { name: "Destaques da Leguelé" });
    expect(secao).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Destaques da Leguelé" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver catálogo" })).toHaveAttribute("href", "/catalogo");
    const nomes = screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(nomes).toEqual(["Maré Alta", "Porto IPA", "Cupuaçu Ale"]);
    expect(screen.getByText("Esgotado")).toBeInTheDocument();
  });

  it("sem destaques a seção some: não renderiza nada", () => {
    const { container } = render(<DestaquesDaHome itens={[]} />);

    expect(container).toBeEmptyDOMElement();
  });

  it("'Adicionar' no card de destaque põe a cerveja na Geladeira e mostra o toast", async () => {
    render(<DestaquesDaHome itens={[cerveja("1", "Maré Alta")]} />);

    await userEvent.click(screen.getByRole("button", { name: "Adicionar Maré Alta" }));

    expect(screen.getByRole("status")).toHaveTextContent("Maré Alta foi para a geladeira");
  });

  it("cada card mostra 'Estilo · volume' e o preço, e o '+' leva o nome da cerveja", () => {
    render(<DestaquesDaHome itens={[cerveja("1", "Maré Alta")]} />);

    expect(screen.getByText("American IPA · 500 ml")).toBeInTheDocument();
    expect(screen.getByText("R$ 32,00")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Adicionar Maré Alta" })).toBeInTheDocument();
  });

  it("a esgotada tem o selo e o '+' desabilitado", () => {
    render(
      <DestaquesDaHome
        itens={[cerveja("1", "Rara", { esgotada: true, quantidadeDisponivel: 0 })]}
      />,
    );

    expect(screen.getByText("Esgotado")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Adicionar Rara" })).toBeDisabled();
  });

  it("os pontos são um por par de cards (6 destaques = 3 pontos) e o primeiro está ativo", () => {
    const itens = ["1", "2", "3", "4", "5", "6"].map((id) => cerveja(id, `Cerveja ${id}`));
    const { container } = render(<DestaquesDaHome itens={itens} />);

    const pontos = container.querySelectorAll("[data-ponto]");
    expect(pontos).toHaveLength(3);
    expect(pontos[0]).toHaveAttribute("data-ativo", "true");
    expect(pontos[1]).toHaveAttribute("data-ativo", "false");
  });
});
