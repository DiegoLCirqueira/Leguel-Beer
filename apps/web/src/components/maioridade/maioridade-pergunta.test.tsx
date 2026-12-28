import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MaioridadePergunta } from "./maioridade-pergunta";

const renderizar = (retorno = "/catalogo?categoria=ipa") =>
  render(<MaioridadePergunta retorno={retorno} confirmar={vi.fn()} />);

describe("MaioridadePergunta", () => {
  it("mostra a pergunta, o apoio e os dois botões, sem os avisos do rodapé", () => {
    renderizar();

    expect(
      screen.getByRole("heading", { level: 1, name: "Você tem 18 anos ou mais?" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Para acessar o site e conhecer nossas cervejas artesanais, confirme sua idade.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sim, tenho 18 anos ou mais" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Não" })).toBeInTheDocument();
    expect(screen.queryByText("Aprecie com moderação.")).not.toBeInTheDocument();
    expect(screen.queryByText("Venda proibida para menores de 18 anos.")).not.toBeInTheDocument();
  });

  it("o botão de confirmar envia o formulário levando o retorno", async () => {
    const confirmar = vi.fn();
    render(<MaioridadePergunta retorno="/catalogo?categoria=ipa" confirmar={confirmar} />);

    await userEvent.click(screen.getByRole("button", { name: "Sim, tenho 18 anos ou mais" }));

    expect(confirmar).toHaveBeenCalledTimes(1);
    const dados = confirmar.mock.calls[0]?.[0] as FormData;
    expect(dados.get("retorno")).toBe("/catalogo?categoria=ipa");
  });

  it("responder não mostra o acesso negado e tira a pergunta", async () => {
    const confirmar = vi.fn();
    render(<MaioridadePergunta retorno="/catalogo" confirmar={confirmar} />);

    await userEvent.click(screen.getByRole("button", { name: "Não" }));

    expect(
      screen.getByRole("heading", { level: 1, name: "Acesso não permitido" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Este site é só para maiores de 18 anos.")).toBeInTheDocument();
    expect(screen.queryByText("Você tem 18 anos ou mais?")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Sim, tenho 18 anos ou mais" })).toBeNull();
    expect(confirmar).not.toHaveBeenCalled();
  });

  it("no acesso negado, os avisos de consumo e de venda não aparecem", async () => {
    renderizar();

    await userEvent.click(screen.getByRole("button", { name: "Não" }));

    expect(screen.queryByText("Aprecie com moderação.")).not.toBeInTheDocument();
    expect(screen.queryByText("Venda proibida para menores de 18 anos.")).not.toBeInTheDocument();
  });

  it("responder não leva o foco para o título do acesso negado", async () => {
    renderizar();

    await userEvent.click(screen.getByRole("button", { name: "Não" }));

    expect(screen.getByRole("heading", { level: 1, name: "Acesso não permitido" })).toHaveFocus();
  });

  it("carrega com prioridade as imagens que aparecem na primeira tela", () => {
    const { container } = renderizar();

    // Com `priority` o next/image não põe loading="lazy" na imagem.
    for (const imagem of container.querySelectorAll("img")) {
      expect(imagem).not.toHaveAttribute("loading", "lazy");
    }
  });

  it("usa a imagem de fundo do estúdio, decorativa", () => {
    const { container } = renderizar();

    const fundo = container.querySelector('img[src*="maioridade%2Ffundo.webp"]');

    expect(fundo).not.toBeNull();
    expect(fundo).toHaveAttribute("alt", "");
  });

  it("serve o logo em larguras para telas de alta densidade (srcset por largura)", () => {
    renderizar();

    const logo = screen.getByRole("img", { name: "Leguelé Beer" });

    expect(logo.getAttribute("srcset")).toMatch(/ 384w/);
    expect(logo).toHaveAttribute("sizes", "128px");
  });

  it("no acesso não permitido, o botão Voltar para a página inicial leva de volta à pergunta", async () => {
    renderizar();
    await userEvent.click(screen.getByRole("button", { name: "Não" }));

    await userEvent.click(screen.getByRole("button", { name: "Voltar para a página inicial" }));

    const pergunta = screen.getByRole("heading", { level: 1, name: "Você tem 18 anos ou mais?" });
    expect(pergunta).toBeInTheDocument();
    expect(pergunta).toHaveFocus();
    expect(screen.queryByText("Acesso não permitido")).not.toBeInTheDocument();
  });

  it("a pergunta não mostra o botão de voltar", () => {
    renderizar();

    expect(screen.queryByRole("button", { name: "Voltar para a página inicial" })).toBeNull();
  });

  it("o botão primário mostra 'Sim, tenho 18+' e mantém o nome acessível completo", () => {
    renderizar();

    const botao = screen.getByRole("button", { name: "Sim, tenho 18 anos ou mais" });

    expect(botao).toHaveTextContent("Sim, tenho 18+");
    expect(botao).toHaveAttribute("aria-label", "Sim, tenho 18 anos ou mais");
  });

  it("destaca '18 anos' do título em verde-limão", () => {
    renderizar();

    expect(screen.getByText("18 anos")).toHaveClass("text-primaria");
  });

  it("a pergunta mostra o aviso da Lei nº 13.106/2015 sem o título do cadastro", () => {
    renderizar();

    const aviso = screen.getByRole("note");

    expect(aviso).toHaveTextContent(
      "A venda de bebidas alcoólicas é proibida para menores de 18 anos (Lei nº 13.106/2015).",
    );
    expect(aviso).not.toHaveTextContent("É necessário ser maior de 18 anos.");
  });

  it("o acesso não permitido não mostra o aviso da lei", async () => {
    renderizar();

    await userEvent.click(screen.getByRole("button", { name: "Não" }));

    expect(screen.queryByRole("note")).not.toBeInTheDocument();
  });

  it("o botão 'Sim' leva o selo circular 18+ à esquerda, só decorativo", () => {
    renderizar();

    const botao = screen.getByRole("button", { name: "Sim, tenho 18 anos ou mais" });
    const icone = botao.querySelector('svg[data-icone="18-mais"]');

    expect(icone).not.toBeNull();
    expect(icone).toHaveAttribute("aria-hidden", "true");
    expect(botao.firstElementChild).toBe(icone);
  });

  it("informa que só há cookies necessários, com link à Privacidade e sem botão de aceitar (LB-21)", () => {
    render(<MaioridadePergunta retorno="/catalogo" confirmar={vi.fn()} />);

    const link = screen.getByRole("link", { name: "Política de Privacidade" });
    expect(link).toHaveAttribute("href", "/privacidade");
    expect(link.closest("p")).toHaveTextContent(
      "Usamos só os cookies necessários para o site funcionar. Política de Privacidade",
    );
    expect(screen.getAllByRole("button")).toHaveLength(2);
  });

  it("no acesso negado o aviso de cookies não aparece", () => {
    render(<MaioridadePergunta retorno="/catalogo" confirmar={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Não" }));

    expect(screen.queryByText(/cookies/)).toBeNull();
  });
});
