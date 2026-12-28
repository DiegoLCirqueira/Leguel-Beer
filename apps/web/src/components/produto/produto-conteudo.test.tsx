import type { CervejaDetalhe } from "@leguele/shared";
import { render as renderRtl, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/catalogo/mare-alta" }));
import { GeladeiraProvider, useGeladeira } from "@/components/geladeira/geladeira-provider";
import { ProdutoConteudo } from "./produto-conteudo";

afterEach(() => localStorage.clear());

/** O seletor de quantidade também é um `status`: junta o texto de todos para achar o do toast. */
const textosDeStatus = () =>
  screen
    .getAllByRole("status")
    .map((e) => e.textContent)
    .join(" | ");

function Contador() {
  const { quantidadeTotal } = useGeladeira();
  return <span data-testid="contador">{quantidadeTotal}</span>;
}

const render = (ui: React.ReactNode) =>
  renderRtl(
    <>
      <Contador />
      {ui}
    </>,
    { wrapper: GeladeiraProvider },
  );

const cerveja = (extra: Partial<CervejaDetalhe> = {}): CervejaDetalhe => ({
  id: "1",
  slug: "mare-alta",
  nome: "Maré Alta",
  estilo: "American IPA",
  categoria: { slug: "ipa", nome: "IPAs", ordem: 1 },
  teorAlcoolico: 6.5,
  ibu: 65,
  volumeMl: 330,
  precoCentavos: 3200,
  destaque: true,
  quantidadeDisponivel: 12,
  esgotada: false,
  imagemUrl: null,
  cadastradaEm: "2026-10-01T10:00:00.000Z",
  descricao: "Uma American IPA de respeito, com amargor marcante.",
  precoAnteriorCentavos: 3690,
  descontoPercentual: 13,
  ...extra,
});

describe("ProdutoConteudo", () => {
  it("mostra o nome, o estilo, o selo da categoria, a ficha, o preço com desconto e a descrição", () => {
    render(<ProdutoConteudo cerveja={cerveja()} />);

    expect(screen.getByRole("heading", { level: 1, name: "Maré Alta" })).toBeInTheDocument();
    expect(screen.getByText("American IPA")).toBeInTheDocument();
    expect(screen.getByText("IPAS")).toBeInTheDocument();
    const ficha = screen.getByRole("list", { name: "Ficha técnica" });
    expect(within(ficha).getByText("Teor alcoólico")).toBeInTheDocument();
    expect(within(ficha).getByText("6,5%")).toBeInTheDocument();
    expect(within(ficha).getByText("Amargor")).toBeInTheDocument();
    expect(within(ficha).getByText("Alto")).toBeVisible();
    expect(within(ficha).getByText("330 ml")).toBeInTheDocument();
    // Espaço que não quebra: "330" e "ml" nunca ficam em linhas diferentes em tela estreita.
    expect(ficha.textContent).toContain("330\u00a0ml");
    expect(screen.getAllByText(/R\$\s*32,00/).length).toBeGreaterThan(0);
    expect(screen.getByText(/R\$\s*36,90/)).toBeInTheDocument();
    expect(screen.getByText("-13%")).toBeInTheDocument();
    expect(
      screen.getByText("Uma American IPA de respeito, com amargor marcante."),
    ).toBeInTheDocument();
  });

  it("o card de preço é um só e o total (unitário × quantidade) acompanha o − e o +", async () => {
    render(<ProdutoConteudo cerveja={cerveja()} />);

    const card = screen.getByRole("group", { name: "Quantidade e preço" });
    expect(within(card).getByRole("button", { name: /Aumentar/ })).toBeInTheDocument();
    expect(within(card).getByText("Total")).toBeInTheDocument();
    expect(within(card).getByText("Preço unitário")).toBeInTheDocument();

    await userEvent.click(within(card).getByRole("button", { name: /Aumentar/ }));
    await userEvent.click(within(card).getByRole("button", { name: /Aumentar/ }));
    expect(within(card).getByText("R$ 96,00")).toBeInTheDocument();
    expect(within(card).getByText("R$ 32,00")).toBeInTheDocument();

    await userEvent.click(within(card).getByRole("button", { name: /Diminuir/ }));
    expect(within(card).getByText("R$ 64,00")).toBeInTheDocument();
  });

  it("o fundo da página é a cena de barris, decorativa", () => {
    const { container } = render(<ProdutoConteudo cerveja={cerveja()} />);

    const fundo = container.querySelector("[data-fundo-barris]");
    expect(fundo).not.toBeNull();
    expect(fundo).toHaveAttribute("aria-hidden", "true");
  });

  it("mostra o card 'Notas de Sabor' com o texto do cadastro; sem o campo, o card não aparece", () => {
    const { unmount } = render(
      <ProdutoConteudo cerveja={cerveja({ notasDeSabor: "Cítrico, herbal e resinoso." })} />,
    );
    const notas = screen.getByRole("region", { name: "Notas de Sabor" });
    expect(within(notas).getByText("Cítrico, herbal e resinoso.")).toBeInTheDocument();
    unmount();

    render(<ProdutoConteudo cerveja={cerveja({ notasDeSabor: null })} />);
    expect(screen.queryByRole("region", { name: "Notas de Sabor" })).not.toBeInTheDocument();
  });

  it.each([
    [20, "Baixo"],
    [26, "Médio"],
    [46, "Alto"],
  ])("IBU %i aparece como Amargor %s, com o IBU no texto de leitor de tela", (ibu, nivel) => {
    render(<ProdutoConteudo cerveja={cerveja({ ibu })} />);

    const item = screen.getByText("Amargor").closest("li")!;
    expect(item).toHaveTextContent(`Amargor${nivel}, IBU ${ibu}`);
    expect(within(item).getByText(`, IBU ${ibu}`)).toHaveClass("sr-only");
  });

  it("sem IBU o indicador de Amargor não aparece", () => {
    render(<ProdutoConteudo cerveja={cerveja({ ibu: null as never })} />);

    expect(screen.queryByText("Amargor")).not.toBeInTheDocument();
    expect(screen.getByText("Teor alcoólico")).toBeInTheDocument();
  });

  it("sem descrição a seção não aparece", () => {
    render(<ProdutoConteudo cerveja={cerveja({ descricao: null })} />);

    expect(
      screen.queryByRole("heading", { level: 2, name: "Sobre a cerveja" }),
    ).not.toBeInTheDocument();
  });

  it.each([
    [3, "Últimas 3 unidades em estoque!"],
    [1, "Última unidade em estoque!"],
    [5, "Últimas 5 unidades em estoque!"],
  ])("com %i disponível(is) avisa: %s", (quantidadeDisponivel, aviso) => {
    render(<ProdutoConteudo cerveja={cerveja({ quantidadeDisponivel })} />);

    expect(screen.getByText(aviso)).toBeInTheDocument();
  });

  it("com 6 ou mais disponíveis não mostra o aviso de estoque", () => {
    render(<ProdutoConteudo cerveja={cerveja({ quantidadeDisponivel: 6 })} />);

    expect(screen.queryByText(/em estoque!/)).not.toBeInTheDocument();
  });

  it("mostra a linha informativa de frete grátis", () => {
    render(<ProdutoConteudo cerveja={cerveja()} />);

    expect(screen.getByText("Frete grátis em compras a partir de R$ 150,00")).toBeInTheDocument();
  });

  it("o seletor vai de 1 até a quantidade disponível", async () => {
    render(<ProdutoConteudo cerveja={cerveja({ quantidadeDisponivel: 2 })} />);

    const grupo = screen.getByRole("group", { name: "Quantidade de Maré Alta" });
    expect(grupo).toHaveTextContent("1");
    await userEvent.click(screen.getByRole("button", { name: "Aumentar quantidade" }));
    expect(grupo).toHaveTextContent("2");
    expect(screen.getByRole("button", { name: "Aumentar quantidade" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("escolher 3 e tocar em 'Adicionar ao pedido' põe 3 unidades e mostra o toast com 'Desfazer'", async () => {
    render(<ProdutoConteudo cerveja={cerveja({ quantidadeDisponivel: 5 })} />);

    const mais = screen.getByRole("button", { name: "Aumentar quantidade" });
    await userEvent.click(mais);
    await userEvent.click(mais);
    await userEvent.click(screen.getByRole("button", { name: "Adicionar ao pedido" }));

    expect(screen.getByTestId("contador")).toHaveTextContent("3");
    expect(textosDeStatus()).toContain("Maré Alta foi para a geladeira");
    await userEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    expect(screen.getByTestId("contador")).toHaveTextContent("0");
  });

  it("o botão 'Adicionar ao pedido' fica no fluxo da página, abaixo do card de quantidade e preço, e não numa barra fixa", () => {
    render(<ProdutoConteudo cerveja={cerveja()} />);

    const card = screen.getByRole("group", { name: "Quantidade e preço" });
    const botao = screen.getByRole("button", { name: "Adicionar ao pedido" });
    expect(card.compareDocumentPosition(botao) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(botao.closest(".fixed")).toBeNull();
    expect(botao.closest("main")).not.toBeNull();
    expect(within(botao).getByTestId("seta-adicionar")).toBeInTheDocument();
  });

  it("passando do disponível mostra 'Só temos N unidades' e nada muda", async () => {
    render(<ProdutoConteudo cerveja={cerveja({ quantidadeDisponivel: 2 })} />);

    await userEvent.click(screen.getByRole("button", { name: "Aumentar quantidade" }));
    const botao = screen.getByRole("button", { name: "Adicionar ao pedido" });
    await userEvent.click(botao);
    await userEvent.click(botao);

    expect(screen.getByTestId("contador")).toHaveTextContent("2");
    expect(textosDeStatus()).toContain("Só temos 2 unidades");
  });

  it("esgotada mostra o selo Esgotado, sem seletor, com o botão desabilitado", () => {
    render(<ProdutoConteudo cerveja={cerveja({ esgotada: true, quantidadeDisponivel: 0 })} />);

    expect(screen.getByText("Esgotado")).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: /Quantidade/ })).not.toBeInTheDocument();
    const botao = screen.getByRole("button", { name: "Adicionar ao pedido" });
    expect(botao).toBeDisabled();
    expect(botao).toHaveAccessibleDescription("Cerveja esgotada.");
  });

  it("com imagem da cerveja descreve a garrafa; sem imagem a padrão é decorativa", () => {
    const { rerender } = render(
      <ProdutoConteudo cerveja={cerveja({ imagemUrl: "https://exemplo.test/mare.webp" })} />,
    );
    expect(screen.getByRole("img", { name: "Maré Alta, American IPA" })).toBeInTheDocument();

    rerender(<ProdutoConteudo cerveja={cerveja({ imagemUrl: null })} />);

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("com 3 na Geladeira e 5 disponíveis, escolher 3 não vai a 5: avisa o limite e nada muda", async () => {
    const mare = cerveja({ quantidadeDisponivel: 5 });
    localStorage.setItem(
      "lb:geladeira",
      JSON.stringify({ versao: 1, itens: [{ cerveja: mare, quantidade: 3 }] }),
    );
    render(<ProdutoConteudo cerveja={mare} />);

    const mais = screen.getByRole("button", { name: "Aumentar quantidade" });
    await userEvent.click(mais);
    await userEvent.click(mais);
    await userEvent.click(screen.getByRole("button", { name: "Adicionar ao pedido" }));

    expect(screen.getByTestId("contador")).toHaveTextContent("3");
    expect(textosDeStatus()).toContain("Só temos 5 unidades");
  });

  describe("abas da ficha (LB-43)", () => {
    const descricao = "Uma American IPA de respeito, com amargor marcante.";
    const nomes = () => screen.queryAllByRole("tab").map((aba) => aba.textContent);

    it("com os dois textos, a descrição passa para a primeira aba e não se repete", () => {
      render(
        <ProdutoConteudo
          cerveja={cerveja({ ingredientes: "Malte e lúpulo.", harmonizacao: "Queijos." })}
        />,
      );

      expect(nomes()).toEqual(["Descrição", "Ingredientes", "Harmonização"]);
      expect(screen.getByRole("tabpanel")).toHaveTextContent(descricao);
      expect(screen.getAllByText(descricao)).toHaveLength(1);
      expect(screen.getByText("Malte e lúpulo.")).not.toBeVisible();
    });

    it.each([
      [{ ingredientes: "Malte e lúpulo." }, ["Descrição", "Ingredientes"]],
      [{ harmonizacao: "Queijos." }, ["Descrição", "Harmonização"]],
      [{ ingredientes: "Malte.", descricao: null }, ["Ingredientes"]],
    ])("cada aba só aparece com o seu texto: %o", (extra, esperadas) => {
      render(<ProdutoConteudo cerveja={cerveja(extra)} />);

      expect(nomes()).toEqual(esperadas);
    });

    it("sem ingredientes nem harmonização não há abas e a descrição fica no topo", () => {
      render(<ProdutoConteudo cerveja={cerveja({ ingredientes: null, harmonizacao: null })} />);

      expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
      expect(screen.getByText(descricao)).toBeVisible();
    });
  });

  describe("linha do frete grátis (LB-44)", () => {
    const linha = () => screen.getByRole("link", { name: /frete grátis/i });

    it("sem o limite da API, fica a linha fixa de R$ 150,00, sem link", () => {
      render(<ProdutoConteudo cerveja={cerveja()} />);

      expect(screen.queryByRole("link", { name: /frete grátis/i })).toBeNull();
      expect(screen.getByText("Frete grátis em compras a partir de R$ 150,00")).toBeInTheDocument();
    });

    it("limite 0 (configuração sem sentido) cai na linha fixa, sem prometer 'a partir de R$ 0,00'", () => {
      render(<ProdutoConteudo cerveja={cerveja()} freteGratisMinimoCentavos={0} />);

      expect(screen.queryByRole("link", { name: /frete grátis/i })).toBeNull();
      expect(screen.getByText("Frete grátis em compras a partir de R$ 150,00")).toBeInTheDocument();
    });

    it("com a Geladeira vazia, mostra o limite que a API mandou (não o valor fixo)", () => {
      render(<ProdutoConteudo cerveja={cerveja()} freteGratisMinimoCentavos={20000} />);

      expect(linha()).toHaveTextContent("Frete grátis em compras a partir de R$ 200,00");
      expect(linha()).toHaveAttribute("href", "/geladeira");
    });

    it("com itens abaixo do limite, diz quanto falta e atualiza ao adicionar", async () => {
      render(<ProdutoConteudo cerveja={cerveja()} freteGratisMinimoCentavos={15000} />);

      await userEvent.click(screen.getByRole("button", { name: "Adicionar ao pedido" }));

      expect(linha()).toHaveTextContent("Faltam R$ 118,00 para o frete grátis");
    });

    it("com o subtotal no limite ou acima, avisa que ganhou o frete grátis", async () => {
      render(<ProdutoConteudo cerveja={cerveja()} freteGratisMinimoCentavos={3200} />);

      await userEvent.click(screen.getByRole("button", { name: "Adicionar ao pedido" }));

      expect(linha()).toHaveTextContent("Você ganhou frete grátis");
    });

    it("a mudança é anunciada (aria-live no texto, que segue dando nome ao link) e a seta é decoração", async () => {
      render(<ProdutoConteudo cerveja={cerveja()} freteGratisMinimoCentavos={15000} />);
      await userEvent.click(screen.getByRole("button", { name: "Adicionar ao pedido" }));

      const aviso = linha().querySelector("[aria-live='polite']");
      expect(aviso).toHaveTextContent("Faltam R$ 118,00 para o frete grátis");
      expect(
        screen.getByRole("link", { name: /^Faltam R\$\s118,00 para o frete grátis$/ }),
      ).toBeInTheDocument();
      expect(linha().querySelector("svg[aria-hidden='true']")).not.toBeNull();
      // role=status dentro do link deixava o link sem nome no Chromium: só aria-live.
      expect(linha().querySelector("[role=status]")).toBeNull();
    });
  });
});
