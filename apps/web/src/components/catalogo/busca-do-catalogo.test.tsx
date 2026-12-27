import type { CatalogoQuery } from "@leguele/shared";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BuscaDoCatalogo } from "./busca-do-catalogo";

const padrao: CatalogoQuery = { disponiveis: false, ordem: "relevancia" };

describe("BuscaDoCatalogo", () => {
  it("é um formulário GET de /catalogo com role=search, campo 'Buscar cerveja' e botão Buscar", () => {
    render(<BuscaDoCatalogo query={padrao} />);

    const form = screen.getByRole("search");
    expect(form).toHaveAttribute("action", "/catalogo");
    expect(form).toHaveAttribute("method", "get");
    const campo = screen.getByRole("searchbox", { name: "Buscar cerveja" });
    expect(campo).toHaveAttribute("name", "busca");
    expect(campo).toHaveAttribute("maxlength", "60");
    expect(campo).toHaveValue("");
    expect(screen.getByRole("button", { name: "Buscar" })).toHaveAttribute("type", "submit");
  });

  it("mostra o termo atual e guarda categoria, ordem e filtros em campos escondidos (sem repetir a busca)", () => {
    const { container } = render(
      <BuscaDoCatalogo
        query={{
          ...padrao,
          busca: "maré",
          categoria: "ipa",
          ordem: "menor-preco",
          teor: "6-ou-mais",
          disponiveis: true,
        }}
      />,
    );

    expect(screen.getByRole("searchbox", { name: "Buscar cerveja" })).toHaveValue("maré");
    const escondidos = Array.from(container.querySelectorAll('input[type="hidden"]')).map(
      (i) => `${i.getAttribute("name")}=${(i as HTMLInputElement).value}`,
    );
    expect(escondidos.sort()).toEqual(
      ["categoria=ipa", "disponiveis=true", "ordem=menor-preco", "teor=6-ou-mais"].sort(),
    );
  });

  it("uma letra só: avisa 'Digite ao menos 2 letras', ligado ao campo, e mantém o que foi digitado", () => {
    render(<BuscaDoCatalogo query={padrao} termoCurto="a" />);

    const campo = screen.getByRole("searchbox", { name: "Buscar cerveja" });
    expect(campo).toHaveValue("a");
    expect(campo).toHaveAttribute("aria-invalid", "true");
    const aviso = screen.getByText("Digite ao menos 2 letras");
    expect(campo.getAttribute("aria-describedby")).toBe(aviso.id);
  });

  it("o campo e o botão têm indicador de foco de teclado (contorno), como o resto da loja", () => {
    render(<BuscaDoCatalogo query={padrao} />);

    for (const el of [
      screen.getByRole("searchbox", { name: "Buscar cerveja" }),
      screen.getByRole("button", { name: "Buscar" }),
    ]) {
      expect(el).toHaveClass("focus-visible:outline-2", "focus-visible:outline-primaria");
      expect(el).not.toHaveClass("outline-none");
    }
  });

  it("com termo curto o campo recebe o foco (a página recarregou), para o leitor ouvir o aviso", () => {
    render(<BuscaDoCatalogo query={padrao} termoCurto="a" />);

    expect(screen.getByRole("searchbox", { name: "Buscar cerveja" })).toHaveFocus();
  });

  it("sem termo curto o campo não rouba o foco", () => {
    render(<BuscaDoCatalogo query={{ ...padrao, busca: "maré" }} />);

    expect(screen.getByRole("searchbox", { name: "Buscar cerveja" })).not.toHaveFocus();
  });

  it("sem termo curto não há aviso nem aria-invalid", () => {
    render(<BuscaDoCatalogo query={{ ...padrao, busca: "maré" }} />);

    expect(screen.queryByText("Digite ao menos 2 letras")).toBeNull();
    const campo = screen.getByRole("searchbox", { name: "Buscar cerveja" });
    expect(campo).not.toHaveAttribute("aria-invalid");
    expect(campo).not.toHaveAttribute("aria-describedby");
  });
});
