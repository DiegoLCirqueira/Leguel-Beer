import type { EnderecoResposta } from "@leguele/shared";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken, buscar, redirecionar } = vi.hoisted(() => ({
  lerToken: vi.fn(),
  buscar: vi.fn(),
  redirecionar: vi.fn((destino: string) => {
    throw new Error(`REDIRECT:${destino}`);
  }),
}));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken }));
vi.mock("@/lib/enderecos/buscar", () => ({ buscarEnderecos: buscar }));
vi.mock("./actions", () => ({ tornarPadraoAction: vi.fn(), excluirEnderecoAction: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: redirecionar }));

import MeusEnderecos from "./page";

const casa: EnderecoResposta = {
  id: "e1",
  apelido: "Casa",
  cep: "57035000",
  rua: "Avenida Fernandes Lima",
  numero: "100",
  bairro: "Farol",
  cidade: "Maceió",
  uf: "AL",
  padrao: true,
  foraDaArea: false,
};

describe("/conta/enderecos", () => {
  beforeEach(() => {
    lerToken.mockResolvedValue("token-1");
    buscar.mockResolvedValue({ tipo: "ok", enderecos: [casa] });
  });

  it("lista os endereços da conta com o título e o subtítulo", async () => {
    render(await MeusEnderecos({ searchParams: Promise.resolve({}) }));

    expect(screen.getByRole("heading", { level: 1, name: "Meus Endereços" })).toBeInTheDocument();
    expect(
      screen.getByText("Gerencie os endereços de entrega dos seus pedidos."),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Casa" })).toBeInTheDocument();
    expect(buscar).toHaveBeenCalledWith("token-1");
  });

  it("cada endereço traz Editar, Excluir e, se não é o principal, Tornar principal", async () => {
    buscar.mockResolvedValue({
      tipo: "ok",
      enderecos: [casa, { ...casa, id: "e2", apelido: "Trabalho", padrao: false }],
    });
    render(await MeusEnderecos({ searchParams: Promise.resolve({}) }));

    expect(screen.getByRole("button", { name: "Excluir: Casa" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Excluir: Trabalho" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Tornar principal: Casa" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tornar principal: Trabalho" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Editar: Casa" })).toHaveAttribute(
      "href",
      "/conta/enderecos/e1/editar",
    );
    expect(screen.getByRole("link", { name: "Editar: Trabalho" })).toHaveAttribute(
      "href",
      "/conta/enderecos/e2/editar",
    );
  });

  it("depois de salvar um endereço fora da área, mostra o aviso âmbar com o texto do desenho", async () => {
    render(await MeusEnderecos({ searchParams: Promise.resolve({ aviso: "fora-da-area" }) }));

    const aviso = screen.getByRole("status");
    expect(aviso).toHaveTextContent("Endereço fora da área de entrega.");
    expect(aviso).toHaveTextContent(
      "No momento, ainda não atendemos esta região. Escolha outro endereço.",
    );
  });

  it("endereço salvo sem virar principal mostra o aviso e aponta Tornar principal", async () => {
    render(await MeusEnderecos({ searchParams: Promise.resolve({ aviso: "principal-falhou" }) }));

    expect(screen.getByRole("status")).toHaveTextContent(
      "O endereço foi salvo, mas não foi possível torná-lo o principal. Use Tornar principal no cartão.",
    );
  });

  it("os dois avisos podem aparecer juntos", async () => {
    render(
      await MeusEnderecos({
        searchParams: Promise.resolve({ aviso: ["fora-da-area", "principal-falhou"] }),
      }),
    );

    expect(screen.getAllByRole("status")).toHaveLength(2);
  });

  it("sem o parâmetro de aviso, não há aviso de fora da área", async () => {
    render(await MeusEnderecos({ searchParams: Promise.resolve({ aviso: "qualquer" }) }));

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("sem endereço salvo, mostra o estado vazio com um só botão Adicionar endereço", async () => {
    buscar.mockResolvedValue({ tipo: "ok", enderecos: [] });
    render(await MeusEnderecos({ searchParams: Promise.resolve({}) }));

    expect(
      screen.getByRole("heading", { level: 2, name: "Nenhum endereço cadastrado" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Adicione um endereço para agilizar seus próximos pedidos."),
    ).toBeInTheDocument();
    const botoes = screen.getAllByRole("link", { name: "Adicionar endereço" });
    expect(botoes).toHaveLength(1);
    expect(botoes[0]).toHaveAttribute("href", "/conta/enderecos/novo");
  });

  it("com a API fora do ar, mostra o erro e 'Tentar de novo' para /conta/enderecos", async () => {
    buscar.mockResolvedValue({ tipo: "erro" });
    render(await MeusEnderecos({ searchParams: Promise.resolve({}) }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Não foi possível carregar seus endereços agora.",
    );
    expect(screen.getByRole("link", { name: "Tentar de novo" })).toHaveAttribute(
      "href",
      "/conta/enderecos",
    );
    expect(screen.getByRole("alert").querySelector("a")).toBeNull();
  });

  it("sem sessão, manda para entrar e voltar para os endereços", async () => {
    lerToken.mockResolvedValue(undefined);

    await expect(MeusEnderecos({ searchParams: Promise.resolve({}) })).rejects.toThrow(
      "REDIRECT:/entrar?retorno=%2Fconta%2Fenderecos",
    );
    expect(buscar).not.toHaveBeenCalled();
  });

  it("sessão recusada pela API também manda para entrar", async () => {
    buscar.mockResolvedValue({ tipo: "sem-sessao" });

    await expect(MeusEnderecos({ searchParams: Promise.resolve({}) })).rejects.toThrow(
      "REDIRECT:/entrar?retorno=%2Fconta%2Fenderecos",
    );
  });

  it("tem o link 'Adicionar novo endereço' para o formulário", async () => {
    render(await MeusEnderecos({ searchParams: Promise.resolve({}) }));

    expect(screen.getByRole("link", { name: "Adicionar endereço" })).toHaveAttribute(
      "href",
      "/conta/enderecos/novo",
    );
  });

  it("com 5 endereços, 'Adicionar novo endereço' fica desabilitado com a dica do limite", async () => {
    buscar.mockResolvedValue({
      tipo: "ok",
      enderecos: ["a", "b", "c", "d", "e"].map((id) => ({ ...casa, id, padrao: id === "a" })),
    });

    render(await MeusEnderecos({ searchParams: Promise.resolve({}) }));

    expect(screen.queryByRole("link", { name: "Adicionar endereço" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Adicionar endereço" })).toBeDisabled();
    expect(screen.getByText("Você pode guardar até 5 endereços.")).toBeInTheDocument();
  });
});
