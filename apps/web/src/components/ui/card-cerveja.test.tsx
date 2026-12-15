import type { CervejaCard } from "@leguele/shared";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CardCerveja } from "./card-cerveja";

const cerveja = (extra: Partial<CervejaCard> = {}): CervejaCard => ({
  id: "1",
  slug: "mare-alta-ipa",
  nome: "Maré Alta IPA",
  estilo: "American IPA",
  categoria: { slug: "ipa", nome: "IPA", ordem: 1 },
  teorAlcoolico: 6.5,
  ibu: 65,
  volumeMl: 500,
  precoCentavos: 3200,
  destaque: true,
  quantidadeDisponivel: 12,
  esgotada: false,
  imagemUrl: null,
  cadastradaEm: "2026-10-01T10:00:00.000Z",
  ...extra,
});

describe("CardCerveja", () => {
  it("mostra a pílula do estilo, o nome, volume e teor numa linha e o preço em reais", () => {
    render(<CardCerveja cerveja={cerveja()} />);

    expect(screen.getByRole("heading", { level: 3, name: "Maré Alta IPA" })).toBeInTheDocument();
    expect(screen.getByText("American IPA")).toBeInTheDocument();
    expect(screen.getByText("500 ml | 6,5% Vol.")).toBeInTheDocument();
    expect(screen.getByText(/R\$\s*32,00/)).toBeInTheDocument();
  });

  it("formata o teor com uma casa decimal, mesmo quando é inteiro", () => {
    render(<CardCerveja cerveja={cerveja({ teorAlcoolico: 5, volumeMl: 355 })} />);

    expect(screen.getByText("355 ml | 5,0% Vol.")).toBeInTheDocument();
  });

  it("mostra a descrição do cadastro, cortada em 3 linhas; sem descrição, a linha some", () => {
    const { rerender } = render(
      <CardCerveja cerveja={cerveja({ descricao: "Lager puro malte, equilibrada." })} />,
    );
    expect(screen.getByText("Lager puro malte, equilibrada.")).toHaveClass("line-clamp-3");

    rerender(<CardCerveja cerveja={cerveja({ descricao: null })} />);
    expect(screen.queryByText("Lager puro malte, equilibrada.")).not.toBeInTheDocument();

    rerender(<CardCerveja cerveja={cerveja()} />);
    expect(document.querySelector("p.line-clamp-3")).toBeNull();
  });

  it("a garrafa fica à esquerda e o texto à direita, na mesma linha do card", () => {
    render(<CardCerveja cerveja={cerveja({ imagemUrl: "https://exemplo.test/mare.webp" })} />);

    const garrafa = screen.getByRole("img", { name: "Maré Alta IPA, American IPA" });
    const titulo = screen.getByRole("heading", { level: 3 });
    expect(garrafa.compareDocumentPosition(titulo) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("preço e botão + ficam numa linha própria na largura do card, abaixo da garrafa e do texto", () => {
    render(<CardCerveja cerveja={cerveja()} aoAdicionar={vi.fn()} />);

    const card = screen.getByRole("article");
    const botao = screen.getByRole("button", { name: "Adicionar" });
    const linha = botao.parentElement!;
    expect(linha.parentElement).toBe(card);
    expect(within(linha).getByText(/R\$\s*32,00/)).toBeInTheDocument();
    const titulo = screen.getByRole("heading", { level: 3 });
    expect(titulo.compareDocumentPosition(linha) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("o estilo longo fica numa linha só, com reticências, e o texto inteiro vai no title", () => {
    const longo = "Red Ale (hibisco e frutas vermelhas)";
    render(<CardCerveja cerveja={cerveja({ estilo: longo })} />);

    const pilula = screen.getByText(longo);
    expect(pilula).toHaveClass("truncate");
    expect(pilula).toHaveAttribute("title", longo);
  });

  it("o estilo é menor em telas estreitas (11 px) e volta a 12 px a partir de 390 px", () => {
    render(<CardCerveja cerveja={cerveja()} />);

    const pilula = screen.getByText("American IPA");
    expect(pilula).toHaveClass("text-[11px]", "min-[390px]:text-xs");
  });

  it("com imagem da cerveja descreve a garrafa; sem imagem usa a imagem padrão, decorativa", () => {
    const { rerender } = render(
      <CardCerveja cerveja={cerveja({ imagemUrl: "https://exemplo.test/mare.webp" })} />,
    );
    expect(screen.getByRole("img", { name: "Maré Alta IPA, American IPA" })).toBeInTheDocument();

    rerender(<CardCerveja cerveja={cerveja({ imagemUrl: null })} />);

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("sem ação de adicionar o botão fica desabilitado, com o motivo para leitores de tela", () => {
    render(<CardCerveja cerveja={cerveja()} />);

    const botao = screen.getByRole("button", { name: "Adicionar" });
    expect(botao).toBeDisabled();
    expect(botao).toHaveAccessibleDescription("A Geladeira ainda não está disponível.");
  });

  it("com a ação de adicionar o botão fica habilitado e a dispara ao tocar", async () => {
    const aoAdicionar = vi.fn();
    render(<CardCerveja cerveja={cerveja()} aoAdicionar={aoAdicionar} />);

    const botao = screen.getByRole("button", { name: "Adicionar" });
    await userEvent.click(botao);

    expect(botao).toBeEnabled();
    expect(aoAdicionar).toHaveBeenCalledOnce();
  });

  it("esgotada mostra o selo Esgotado e o Adicionar desabilitado, mesmo com ação de adicionar", () => {
    const aoAdicionar = vi.fn();
    render(
      <CardCerveja
        cerveja={cerveja({ esgotada: true, quantidadeDisponivel: 0 })}
        aoAdicionar={aoAdicionar}
      />,
    );

    expect(screen.getByText("Esgotado")).toBeInTheDocument();
    const botao = screen.getByRole("button", { name: "Adicionar" });
    expect(botao).toBeDisabled();
    expect(botao).toHaveAccessibleDescription("Cerveja esgotada.");
  });

  it("disponível não mostra o selo Esgotado", () => {
    render(<CardCerveja cerveja={cerveja()} aoAdicionar={vi.fn()} />);

    expect(screen.queryByText("Esgotado")).not.toBeInTheDocument();
  });

  it("o nome da cerveja é um link para a página dela e o Adicionar continua clicável", async () => {
    const aoAdicionar = vi.fn();
    render(<CardCerveja cerveja={cerveja()} aoAdicionar={aoAdicionar} />);

    expect(screen.getByRole("link", { name: "Maré Alta IPA" })).toHaveAttribute(
      "href",
      "/catalogo/mare-alta-ipa",
    );
    await userEvent.click(screen.getByRole("button", { name: "Adicionar" }));

    expect(aoAdicionar).toHaveBeenCalledOnce();
  });
});
