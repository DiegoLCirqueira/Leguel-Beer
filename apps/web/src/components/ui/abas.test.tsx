import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Abas } from "./index";

const itens = [
  { id: "descricao", rotulo: "Descrição", conteudo: "Texto da descrição" },
  { id: "ingredientes", rotulo: "Ingredientes", conteudo: "Texto dos ingredientes" },
  { id: "harmonizacao", rotulo: "Harmonização", conteudo: "Texto da harmonização" },
];

const aba = (name: string) => screen.getByRole("tab", { name });
const painel = () => screen.getByRole("tabpanel");

describe("Abas", () => {
  it("abre na primeira aba, com o painel nomeado por ela e os outros escondidos", () => {
    render(<Abas rotulo="Sobre a Maré Alta" itens={itens} />);

    expect(screen.getByRole("tablist", { name: "Sobre a Maré Alta" })).toBeInTheDocument();
    expect(aba("Descrição")).toHaveAttribute("aria-selected", "true");
    expect(aba("Ingredientes")).toHaveAttribute("aria-selected", "false");
    expect(aba("Ingredientes")).toHaveClass("min-h-11");
    expect(screen.getAllByRole("tabpanel")).toHaveLength(1);
    expect(painel()).toHaveAccessibleName("Descrição");
    expect(painel()).toHaveTextContent("Texto da descrição");
    expect(aba("Descrição")).toHaveAttribute("aria-controls", painel().id);
  });

  it("o toque troca o painel", async () => {
    render(<Abas rotulo="Sobre" itens={itens} />);

    await userEvent.click(aba("Harmonização"));

    expect(aba("Harmonização")).toHaveAttribute("aria-selected", "true");
    expect(aba("Descrição")).toHaveAttribute("aria-selected", "false");
    expect(painel()).toHaveTextContent("Texto da harmonização");
  });

  it("setas, Home e End movem a seleção e o foco, dando a volta", async () => {
    render(<Abas rotulo="Sobre" itens={itens} />);
    const esperar = (name: string) => {
      expect(aba(name)).toHaveFocus();
      expect(aba(name)).toHaveAttribute("aria-selected", "true");
    };

    await userEvent.tab();
    esperar("Descrição");
    await userEvent.keyboard("{ArrowLeft}");
    esperar("Harmonização");
    await userEvent.keyboard("{ArrowRight}");
    esperar("Descrição");
    await userEvent.keyboard("{End}");
    esperar("Harmonização");
    await userEvent.keyboard("{Home}");
    esperar("Descrição");
    // Só a aba escolhida entra na ordem do Tab: o próximo Tab vai ao painel.
    await userEvent.tab();
    expect(painel()).toHaveFocus();
  });

  it("a tecla usada pelas abas não rola a página (preventDefault)", () => {
    render(<Abas rotulo="Sobre" itens={itens} />);

    for (const key of ["ArrowRight", "ArrowLeft", "End", "Home"]) {
      // fireEvent devolve false quando o evento foi cancelado.
      expect(fireEvent.keyDown(screen.getByRole("tab", { selected: true }), { key })).toBe(false);
    }
  });

  it.each(["altKey", "metaKey", "ctrlKey", "shiftKey"])(
    "com %s a tecla fica com o navegador (voltar, por exemplo)",
    (modificador) => {
      render(<Abas rotulo="Sobre" itens={itens} />);

      for (const key of ["ArrowLeft", "ArrowRight", "Home", "End"]) {
        expect(fireEvent.keyDown(aba("Descrição"), { key, [modificador]: true })).toBe(true);
      }
      expect(aba("Descrição")).toHaveAttribute("aria-selected", "true");
    },
  );

  it("o painel preserva as linhas digitadas e quebra palavra longa", () => {
    render(<Abas rotulo="Sobre" itens={itens} />);

    expect(painel()).toHaveClass("whitespace-pre-line", "break-words");
  });
});
