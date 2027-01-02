import type { EnderecoResposta, PedidoDaLista, PerfilResponse } from "@leguele/shared";
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken, buscarPerfil, buscarEnderecos, listarRecentes, redirecionar } = vi.hoisted(
  () => ({
    lerToken: vi.fn(),
    buscarPerfil: vi.fn(),
    buscarEnderecos: vi.fn(),
    listarRecentes: vi.fn(),
    redirecionar: vi.fn((destino: string) => {
      throw new Error(`REDIRECT:${destino}`);
    }),
  }),
);
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken }));
vi.mock("@/lib/conta/buscar-perfil", () => ({ buscarPerfil }));
vi.mock("@/lib/enderecos/buscar", () => ({ buscarEnderecos }));
vi.mock("@/lib/pedidos/listar-recentes", () => ({ listarPedidosRecentes: listarRecentes }));
vi.mock("next/navigation", () => ({
  redirect: redirecionar,
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("../../sair/actions", () => ({ sairAction: vi.fn() }));

import Conta from "./page";

const perfil: PerfilResponse = {
  id: "6f1c2d3e-4a5b-4c6d-8e7f-0a1b2c3d4e5f",
  email: "diego.lins@email.com",
  nome: "Diego Lins",
  telefone: "82998765432",
  dataNascimento: "2004-04-12",
  papel: "cliente",
  aceite: { termosVersao: "1", privacidadeVersao: "1", aceitoEm: "2026-12-01T10:00:00.000Z" },
};

const endereco = (id: string): EnderecoResposta => ({
  id,
  apelido: "Casa",
  cep: "57035000",
  rua: "Avenida Fernandes Lima",
  numero: "100",
  bairro: "Farol",
  cidade: "Maceió",
  uf: "AL",
  padrao: id === "e1",
  foraDaArea: false,
});

const pedido = (n: number, status: PedidoDaLista["status"]): PedidoDaLista => ({
  id: `id-${n}`,
  numero: `#LB00129${n}`,
  status,
  criadoEm: "2026-11-09T22:14:00.000Z",
  quantidadeDeItens: 2,
  cervejas: ["Maré Alta"],
  totalCentavos: 9660,
});

describe("/conta (Conta rica)", () => {
  beforeEach(() => {
    lerToken.mockResolvedValue("token-1");
    buscarPerfil.mockResolvedValue({ tipo: "ok", perfil });
    buscarEnderecos.mockResolvedValue({ tipo: "ok", enderecos: [endereco("e1"), endereco("e2")] });
    listarRecentes.mockResolvedValue({
      tipo: "ok",
      pedidos: [pedido(2, "em-preparo"), pedido(1, "entregue")],
    });
  });

  it("sem sessão vai a /entrar e volta à conta depois", async () => {
    lerToken.mockResolvedValue(undefined);

    await expect(Conta()).rejects.toThrow("REDIRECT:/entrar?retorno=%2Fconta");
  });

  it("mostra no avatar a arte do lúpulo de cartola, decorativa e sem deslocar a saudação", async () => {
    const { container } = render(await Conta());

    const avatar = container.querySelector('img[src*="lupulo-cartola"]');
    const url = new URL(avatar?.getAttribute("src") ?? "", window.location.origin);
    expect(url.searchParams.get("url") ?? url.pathname).toBe("/marca/lupulo-cartola.webp");
    expect(avatar).toHaveAttribute("alt", "");
    expect(avatar).toHaveAttribute("width", "166");
    expect(avatar).toHaveAttribute("height", "240");
    expect(avatar?.parentElement).toHaveClass("size-20", "rounded-full", "border-primaria");
  });

  it("nome enorme: saudação em até 2 linhas, nome inteiro acessível e avatar preso ao topo", async () => {
    const nome = "Maximilianoalexandrinodasilvaxavier";
    buscarPerfil.mockResolvedValue({
      tipo: "ok",
      perfil: { ...perfil, nome: `${nome} Souza` },
    });
    const { container } = render(await Conta());

    const saudacao = screen.getByRole("heading", { level: 2, name: `Olá, ${nome}!` });
    // Abaixo de 320 px (zoom de 200%) o nome não é cortado.
    expect(saudacao).toHaveClass("min-[320px]:line-clamp-2", "break-words");
    expect(saudacao).not.toHaveClass("line-clamp-2");
    // Sem min-w-0 a coluna do texto não encolhe e o nome sem espaços estoura a tela.
    expect(saudacao.parentElement).toHaveClass("min-w-0");
    const circulo = container.querySelector('img[src*="lupulo-cartola"]')?.parentElement;
    expect(circulo).toHaveClass("self-start");
  });

  it("mostra o título, a saudação com o primeiro nome e o texto de apoio", async () => {
    render(await Conta());

    expect(screen.getByRole("heading", { level: 1, name: "Minha Conta" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Olá, Diego!" })).toBeInTheDocument();
    expect(screen.getByText("Gerencie seus dados, endereços e pedidos.")).toBeInTheDocument();
  });

  it("leva a Segurança e Suporte, depois dos pedidos recentes e antes da cópia dos dados", async () => {
    render(await Conta());

    const seguranca = screen.getByRole("link", { name: "Segurança" });
    const suporte = screen.getByRole("link", { name: "Suporte" });
    expect(seguranca).toHaveAttribute("href", "/conta/seguranca");
    expect(suporte).toHaveAttribute("href", "/conta/suporte");
    for (const link of [seguranca, suporte]) expect(link).toHaveClass("min-h-14");
    const depois = Node.DOCUMENT_POSITION_FOLLOWING;
    const recentes = screen.getByRole("link", { name: /Ver todos/ });
    const copia = screen.getByRole("region", { name: "Cópia dos seus dados" });
    expect(recentes.compareDocumentPosition(seguranca) & depois).toBeTruthy();
    expect(suporte.compareDocumentPosition(copia) & depois).toBeTruthy();
  });

  it("tem o item Cópia dos seus dados com o botão Baixar meus dados, depois do cartão Meus dados", async () => {
    render(await Conta());

    const seus = screen.getByRole("region", { name: "Cópia dos seus dados" });
    expect(within(seus).getByRole("button", { name: "Baixar meus dados" })).toBeInTheDocument();
    const meus = screen.getByRole("region", { name: "Meus dados" });
    expect(meus.compareDocumentPosition(seus) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("Meus dados tem o botão Editar que abre Dados pessoais", async () => {
    render(await Conta());

    const cartao = screen.getByRole("region", { name: "Meus dados" });
    expect(within(cartao).getByRole("link", { name: "Editar" })).toHaveAttribute(
      "href",
      "/conta/dados-pessoais",
    );
  });

  it("Meus dados traz nome, e-mail, data de nascimento e telefone reais, só leitura", async () => {
    render(await Conta());

    const cartao = screen.getByRole("region", { name: "Meus dados" });
    expect(within(cartao).getByText("Diego Lins")).toBeInTheDocument();
    expect(within(cartao).getByText("diego.lins@email.com")).toBeInTheDocument();
    expect(within(cartao).getByText("12/04/2004")).toBeInTheDocument();
    expect(within(cartao).getByText("(82) 99876-5432")).toBeInTheDocument();
    expect(within(cartao).getByText("Telefone (opcional)")).toBeInTheDocument();
    expect(within(cartao).queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("telefone e data sem valor deixam a linha só com o rótulo", async () => {
    buscarPerfil.mockResolvedValue({
      tipo: "ok",
      perfil: { ...perfil, telefone: null, dataNascimento: null },
    });
    render(await Conta());

    const cartao = screen.getByRole("region", { name: "Meus dados" });
    expect(within(cartao).getByText("Telefone (opcional)")).toBeInTheDocument();
    expect(within(cartao).getByText("Data de nascimento")).toBeInTheDocument();
    expect(within(cartao).queryByText("(82) 99876-5432")).not.toBeInTheDocument();
  });

  it("saudação com nome composto usa só o primeiro nome", async () => {
    buscarPerfil.mockResolvedValue({
      tipo: "ok",
      perfil: { ...perfil, nome: "Maria Clara Souza" },
    });
    render(await Conta());

    expect(screen.getByRole("heading", { level: 2, name: "Olá, Maria!" })).toBeInTheDocument();
  });

  it.each([
    [[], "Nenhum endereço cadastrado"],
    [["e1"], "1 endereço cadastrado"],
    [["e1", "e2", "e3"], "3 endereços cadastrados"],
  ])("o cartão Meus endereços com %j diz '%s'", async (ids, texto) => {
    buscarEnderecos.mockResolvedValue({ tipo: "ok", enderecos: ids.map(endereco) });
    render(await Conta());

    const cartao = screen.getByRole("link", { name: /Meus endereços/ });
    expect(cartao).toHaveAttribute("href", "/conta/enderecos");
    expect(cartao).toHaveTextContent(texto);
  });

  it("o cartão Meus pedidos mostra o último pedido com o selo do status e abre a lista", async () => {
    render(await Conta());

    const cartao = screen.getByRole("link", { name: /Meus pedidos/ });
    expect(cartao).toHaveAttribute("href", "/conta/pedidos");
    expect(cartao).toHaveTextContent("Último pedido: #LB001292");
    expect(within(cartao).getByText("Em preparo")).toBeInTheDocument();
  });

  it("sem pedidos: 'Nenhum pedido ainda', sem selo e sem a seção Pedidos recentes", async () => {
    listarRecentes.mockResolvedValue({ tipo: "ok", pedidos: [] });
    render(await Conta());

    expect(screen.getByRole("link", { name: /Meus pedidos/ })).toHaveTextContent(
      "Nenhum pedido ainda",
    );
    expect(screen.queryByRole("region", { name: "Pedidos recentes" })).not.toBeInTheDocument();
  });

  it("Pedidos recentes lista os pedidos com número, data, selo e total, e abre o detalhe", async () => {
    render(await Conta());

    const secao = screen.getByRole("region", { name: "Pedidos recentes" });
    expect(within(secao).getByRole("link", { name: "Ver todos" })).toHaveAttribute(
      "href",
      "/conta/pedidos",
    );
    const linhas = within(secao).getAllByRole("link", { name: /#LB/ });
    expect(linhas).toHaveLength(2);
    expect(linhas[0]).toHaveAttribute("href", "/conta/pedidos/id-2");
    expect(linhas[0]).toHaveTextContent("#LB001292");
    expect(linhas[0]).toHaveTextContent("09/11, 19:14");
    expect(linhas[0]).toHaveTextContent("Em preparo");
    expect(linhas[0]).toHaveTextContent("R$ 96,60");
    expect(linhas[1]).toHaveTextContent("Entregue");
  });

  it("erro nos pedidos mantém dados e endereços e oferece Tentar de novo", async () => {
    listarRecentes.mockResolvedValue({ tipo: "erro" });
    render(await Conta());

    expect(screen.getByRole("region", { name: "Meus dados" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Meus endereços/ })).toBeInTheDocument();
    expect(screen.getByText("Não foi possível carregar seus pedidos.")).toBeInTheDocument();
    const retry = screen.getByRole("link", { name: "Tentar de novo" });
    expect(retry).toHaveAttribute("href", "/conta");
    expect(retry).toHaveAttribute("data-tentar-de-novo");
    const aviso = screen.getByRole("alert");
    expect(aviso).toHaveTextContent("Não foi possível carregar seus pedidos.");
    expect(aviso.querySelector("a")).toBeNull();
  });

  it("erro no perfil mostra o aviso no cartão de dados, sem derrubar a página", async () => {
    buscarPerfil.mockResolvedValue({ tipo: "erro" });
    render(await Conta());

    expect(screen.getByText("Não foi possível carregar seus dados agora.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sair da conta" })).toBeInTheDocument();
  });

  it("erro no perfil oferece Tentar de novo dentro do cartão de dados", async () => {
    buscarPerfil.mockResolvedValue({ tipo: "erro" });
    render(await Conta());

    const cartao = screen.getByRole("region", { name: "Meus dados" });
    expect(within(cartao).getByRole("link", { name: "Tentar de novo" })).toHaveAttribute(
      "href",
      "/conta",
    );
    expect(within(cartao).getByRole("link", { name: "Tentar de novo" })).toHaveAttribute(
      "data-tentar-de-novo",
    );
    const aviso = within(cartao).getByRole("alert");
    expect(aviso).toHaveTextContent("Não foi possível carregar seus dados agora.");
    expect(aviso.querySelector("a")).toBeNull();
  });

  it("erro nos endereços avisa no cartão em vez de sumir calado, e o cartão segue levando à lista", async () => {
    buscarEnderecos.mockResolvedValue({ tipo: "erro" });
    render(await Conta());

    const cartao = screen.getByRole("link", { name: /Meus endereços/ });
    expect(cartao).toHaveAttribute("href", "/conta/enderecos");
    expect(cartao).toHaveTextContent("Não foi possível carregar seus endereços agora.");
  });

  it("'Sair da conta' é um botão que envia o formulário de saída", async () => {
    render(await Conta());

    const sair = screen.getByRole("button", { name: "Sair da conta" });
    expect(sair).toHaveAttribute("type", "submit");
    expect(sair.closest("form")).not.toBeNull();
    expect(screen.queryByRole("button", { name: "Sair" })).not.toBeInTheDocument();
  });

  it("mantém o rodapé legal abaixo de 'Sair da conta'", async () => {
    render(await Conta());

    const sair = screen.getByRole("button", { name: "Sair da conta" });
    const rodape = screen.getByRole("contentinfo");
    expect(sair.compareDocumentPosition(rodape) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
