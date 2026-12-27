import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken, catalogo, criar, empurrar } = vi.hoisted(() => ({
  lerToken: vi.fn(),
  catalogo: vi.fn(),
  criar: vi.fn(),
  empurrar: vi.fn(),
}));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken }));
vi.mock("@/lib/admin/categorias", () => ({ buscarCategorias: catalogo }));
vi.mock("../actions", () => ({ criarCervejaAction: criar }));
vi.mock("next/navigation", () => ({
  redirect: (d: string) => {
    throw new Error(`REDIRECT:${d}`);
  },
  useRouter: () => ({ push: empurrar, refresh: vi.fn() }),
}));

import NovoProduto from "./page";

const abrir = async () => render(await NovoProduto());
async function preencherOBasico() {
  await userEvent.type(screen.getByLabelText(/^Nome/), "Maré Alta");
  await userEvent.selectOptions(screen.getByLabelText(/^Categoria/), "ipa");
  await userEvent.type(screen.getByLabelText(/^Estilo/), "American IPA");
  await userEvent.type(screen.getByLabelText(/^Preço \(R\$\)/), "24,90");
  await userEvent.type(screen.getByLabelText(/^Volume/), "500");
  await userEvent.type(screen.getByLabelText(/^Teor alcoólico/), "6,5");
  await userEvent.type(screen.getByLabelText(/^IBU/), "40");
  await userEvent.type(screen.getByLabelText(/^Estoque inicial/), "12");
}

describe("/admin/cervejas/nova", () => {
  beforeEach(() => {
    lerToken.mockResolvedValue("tok");
    catalogo.mockResolvedValue({
      tipo: "ok",
      categorias: [
        { id: "ipa", slug: "ipa", nome: "IPAs", ordem: 1, totalDeCervejas: 3, cervejasAtivas: 3 },
        {
          id: "sour",
          slug: "sour",
          nome: "Sours",
          ordem: 2,
          totalDeCervejas: 0,
          cervejasAtivas: 0,
        },
      ],
    });
    criar.mockReset();
    empurrar.mockReset();
  });

  it("sem sessão leva a entrar", async () => {
    lerToken.mockResolvedValue(undefined);
    await expect(abrir()).rejects.toThrow("REDIRECT:/entrar?retorno=%2Fadmin%2Fcervejas%2Fnova");
  });

  it("mostra o título e as categorias do catálogo no seletor", async () => {
    await abrir();

    expect(screen.getByRole("heading", { level: 1, name: "Novo produto" })).toBeInTheDocument();
    const opcoes = screen.getByLabelText(/^Categoria/).querySelectorAll("option");
    expect([...opcoes].map((o) => o.textContent)).toEqual(["Escolha", "IPAs", "Sours"]);
  });

  it("converte preço e teor, manda o cadastro e abre a edição da cerveja criada", async () => {
    criar.mockResolvedValue({ tipo: "ok", id: "novo-id" });
    await abrir();

    await preencherOBasico();
    await userEvent.click(screen.getByRole("button", { name: "Salvar produto" }));

    expect(criar).toHaveBeenCalledWith({
      nome: "Maré Alta",
      categoriaSlug: "ipa",
      estilo: "American IPA",
      precoCentavos: 2490,
      volumeMl: 500,
      teorAlcoolico: 6.5,
      ibu: 40,
      estoqueInicial: 12,
      estoqueMinimo: 6,
      destaque: false,
      ativa: true,
    });
    await vi.waitFor(() => expect(empurrar).toHaveBeenCalledWith("/admin/cervejas/novo-id"));
  });

  it("campo obrigatório vazio mostra o erro no campo e nada é enviado", async () => {
    await abrir();

    await userEvent.click(screen.getByRole("button", { name: "Salvar produto" }));

    expect(criar).not.toHaveBeenCalled();
    expect(await screen.findByText("Informe o nome.")).toBeInTheDocument();
    expect(screen.getByText("Informe um preço maior que zero.")).toBeInTheDocument();
  });

  it("preço anterior menor que o atual mostra o texto do card", async () => {
    await abrir();
    await preencherOBasico();

    await userEvent.type(screen.getByLabelText(/^Preço anterior/), "20,00");
    await userEvent.click(screen.getByRole("button", { name: "Salvar produto" }));

    expect(
      await screen.findByText("O preço anterior deve ser maior que o atual"),
    ).toBeInTheDocument();
    expect(criar).not.toHaveBeenCalled();
  });

  it("recusa da API (categoria cheia) mostra a mensagem da API", async () => {
    criar.mockResolvedValue({
      tipo: "recusado",
      mensagem: "A categoria IPA já tem 4 cervejas ativas. Desative uma antes.",
    });
    await abrir();
    await preencherOBasico();

    await userEvent.click(screen.getByRole("button", { name: "Salvar produto" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "A categoria IPA já tem 4 cervejas ativas. Desative uma antes.",
    );
    expect(empurrar).not.toHaveBeenCalled();
  });

  it("dois envios no mesmo tick chamam a ação uma vez só", async () => {
    const { act, fireEvent } = await import("@testing-library/react");
    let liberar: (v: unknown) => void = () => {};
    criar.mockReturnValue(new Promise((r) => (liberar = r)));
    await abrir();
    await preencherOBasico();

    const form = screen.getByRole("button", { name: "Salvar produto" }).closest("form")!;
    act(() => {
      fireEvent.submit(form);
      fireEvent.submit(form);
    });

    expect(criar).toHaveBeenCalledTimes(1);
    liberar({ tipo: "ok", id: "x" });
  });

  it("se GET /admin/categorias falha, o formulário avisa e leva o Tentar de novo de volta a esta tela", async () => {
    catalogo.mockResolvedValue({ tipo: "erro" });

    await abrir();

    expect(screen.getByRole("status")).toHaveTextContent(
      "Não foi possível carregar as categorias.",
    );
    expect(screen.getByRole("link", { name: "Tentar de novo" })).toHaveAttribute(
      "href",
      "/admin/cervejas/nova",
    );
  });
});
