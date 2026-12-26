import type { ItemDoEstoque } from "@leguele/shared";
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken, buscar } = vi.hoisted(() => ({ lerToken: vi.fn(), buscar: vi.fn() }));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken }));
vi.mock("@/lib/admin/estoque", () => ({ buscarEstoque: buscar }));
vi.mock("next/navigation", () => ({
  redirect: (d: string) => {
    throw new Error(`REDIRECT:${d}`);
  },
}));

import Estoque from "./page";

const item = (extra: Partial<ItemDoEstoque> = {}): ItemDoEstoque => ({
  cervejaId: "id-1",
  nome: "Maré Alta",
  fisico: 10,
  reservado: 2,
  disponivel: 8,
  minimo: 5,
  baixo: false,
  ...extra,
});
const abrir = async () => render(await Estoque());

describe("/admin/estoque", () => {
  beforeEach(() => {
    lerToken.mockResolvedValue("tok");
    buscar.mockResolvedValue({
      tipo: "ok",
      itens: [
        item({
          cervejaId: "id-2",
          nome: "Umbu Gose",
          disponivel: 3,
          fisico: 3,
          reservado: 0,
          baixo: true,
        }),
        item(),
      ],
    });
  });

  it("sem sessão leva a entrar e volta ao estoque", async () => {
    lerToken.mockResolvedValue(undefined);
    await expect(abrir()).rejects.toThrow("REDIRECT:/entrar?retorno=%2Fadmin%2Festoque");
  });

  it("mostra por cerveja físico, reservado, disponível e mínimo, na ordem que a API manda", async () => {
    await abrir();

    expect(screen.getByRole("heading", { level: 1, name: "Estoque" })).toBeInTheDocument();
    const cartoes = screen.getAllByRole("listitem");
    expect(cartoes).toHaveLength(2);
    expect(cartoes[0]).toHaveTextContent("Umbu Gose");
    expect(cartoes[1]).toHaveTextContent("Físico 10");
    expect(cartoes[1]).toHaveTextContent("Reservado 2");
    expect(cartoes[1]).toHaveTextContent("Disponível 8");
    expect(cartoes[1]).toHaveTextContent("Mínimo 5");
  });

  it("o selo Baixo aparece só nas cervejas com estoque baixo", async () => {
    await abrir();

    const [primeiro, segundo] = screen.getAllByRole("listitem");
    expect(within(primeiro!).getByText("Baixo")).toBeInTheDocument();
    expect(within(segundo!).queryByText("Baixo")).not.toBeInTheDocument();
  });

  it("cada cerveja tem o link Ajustar e histórico para a sua página", async () => {
    await abrir();

    const links = screen.getAllByRole("link", { name: /Ajustar e histórico/ });
    expect(links[0]).toHaveAttribute("href", "/admin/estoque/id-2");
  });

  it("erro ao carregar mostra o aviso e Tentar de novo", async () => {
    buscar.mockResolvedValue({ tipo: "erro" });
    await abrir();

    expect(screen.getByText("Não foi possível carregar o estoque.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tentar de novo" })).toHaveAttribute(
      "href",
      "/admin/estoque",
    );
    expect(screen.getByRole("link", { name: "Tentar de novo" })).toHaveAttribute(
      "data-tentar-de-novo",
    );
    // O aviso é só o texto: o link de retry fica fora do role=alert.
    const alertaDaFalha = screen.getByRole("alert");
    expect(alertaDaFalha).toHaveTextContent("Não foi possível carregar");
    expect(alertaDaFalha.querySelector("a")).toBeNull();
  });
});
