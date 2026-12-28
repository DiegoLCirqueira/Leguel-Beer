import type { ResumoDoAdmin } from "@leguele/shared";
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken, buscar, estoque, cervejas, fila } = vi.hoisted(() => ({
  lerToken: vi.fn(),
  buscar: vi.fn(),
  estoque: vi.fn(),
  cervejas: vi.fn(),
  fila: vi.fn(),
}));
vi.mock("@/lib/admin/estoque", () => ({ buscarEstoque: estoque }));
vi.mock("@/lib/admin/cervejas", () => ({ listarCervejasDoAdmin: cervejas }));
vi.mock("@/lib/admin/pedidos", () => ({ listarFilaDoAdmin: fila }));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken }));
vi.mock("@/lib/admin/buscar-resumo", () => ({ buscarResumoDoAdmin: buscar }));
vi.mock("next/navigation", () => ({
  redirect: (destino: string) => {
    throw new Error(`REDIRECT:${destino}`);
  },
}));

import Admin from "./page";

const resumo = (extra: Partial<ResumoDoAdmin> = {}): ResumoDoAdmin => ({
  cervejasComEstoqueBaixo: 3,
  pedidosPagosAguardandoPreparo: 5,
  pedidosDeHoje: 24,
  faturamentoHoje: 128490,
  ...extra,
});
const abrir = async () => render(await Admin());

describe("/admin (Resumo)", () => {
  beforeEach(() => {
    lerToken.mockResolvedValue("tok");
    buscar.mockResolvedValue({ tipo: "ok", resumo: resumo() });
    estoque.mockResolvedValue({
      tipo: "ok",
      itens: [
        {
          cervejaId: "c1",
          nome: "Maré Alta",
          fisico: 4,
          reservado: 0,
          disponivel: 4,
          minimo: 5,
          baixo: true,
        },
      ],
    });
    cervejas.mockResolvedValue({
      tipo: "ok",
      cervejas: [
        {
          id: "c1",
          nome: "Maré Alta",
          estilo: "IPA",
          volumeMl: 355,
          precoCentavos: 2490,
          imagemUrl: null,
          ativa: true,
          categoria: { slug: "hop", nome: "Hop" },
        },
      ],
    });
    fila.mockResolvedValue({
      tipo: "ok",
      pedidos: [
        {
          id: "p1",
          numero: "#LB0001",
          status: "pago",
          criadoEm: "2026-12-10T15:42:00.000Z",
          totalCentavos: 8990,
          bairro: null,
        },
      ],
      proximoCursor: null,
    });
  });

  it("mostra as listas Produtos e Pedidos recentes com a API existente", async () => {
    await abrir();

    expect(screen.getByRole("heading", { level: 2, name: "Produtos" })).toBeInTheDocument();
    expect(screen.getByText("Estoque: 4 un")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Pedidos recentes" })).toBeInTheDocument();
    expect(screen.getByText("#LB0001")).toBeInTheDocument();
    expect(cervejas).toHaveBeenCalledWith("tok", { estado: "ativas" });
    expect(fila).toHaveBeenCalledWith("tok", {});
  });

  it("se uma lista falha, só ela mostra o aviso e o resto do Resumo segue", async () => {
    fila.mockResolvedValue({ tipo: "erro" });
    await abrir();

    expect(screen.getByText("Não foi possível carregar os pedidos recentes.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Produtos" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Pedidos de hoje" })).toBeInTheDocument();
  });

  it("sem sessão leva a entrar e volta ao admin", async () => {
    lerToken.mockResolvedValue(undefined);

    await expect(abrir()).rejects.toThrow("REDIRECT:/entrar?retorno=%2Fadmin");
  });

  it("mostra o título Painel e o apoio", async () => {
    await abrir();

    const titulo = screen.getByRole("heading", { level: 1, name: "Painel" });
    expect(titulo).toBeInTheDocument();
    expect(titulo.className).toContain("text-2xl");
    expect(screen.getByText("Gestão da sua cervejaria")).toBeInTheDocument();
  });

  it("mostra pedidos de hoje e faturamento de hoje, sem variação percentual inventada", async () => {
    await abrir();

    const pedidos = screen.getByRole("group", { name: "Pedidos de hoje" });
    expect(within(pedidos).getByText("24")).toBeInTheDocument();
    const faturamento = screen.getByRole("group", { name: "Faturamento hoje" });
    expect(within(faturamento).getByText("R$ 1.284,90")).toBeInTheDocument();
    expect(screen.queryByText(/[+↑]\s?\d+%/)).not.toBeInTheDocument();
  });

  it("Estoque baixo leva a Estoque, no singular e no plural", async () => {
    await abrir();
    const cartao = screen.getByRole("link", { name: /Estoque baixo/ });
    expect(cartao).toHaveAttribute("href", "/admin/estoque");
    expect(cartao).toHaveTextContent("3 produtos");
  });

  it("Estoque baixo com 1 produto fica no singular", async () => {
    buscar.mockResolvedValue({ tipo: "ok", resumo: resumo({ cervejasComEstoqueBaixo: 1 }) });
    await abrir();

    expect(screen.getByRole("link", { name: /Estoque baixo/ })).toHaveTextContent("1 produto");
    expect(screen.getByRole("link", { name: /Estoque baixo/ })).not.toHaveTextContent("1 produtos");
  });

  it("Pedidos pendentes diz 'pagos aguardando preparo' e leva a Pedidos filtrado por Pago", async () => {
    await abrir();

    const grupo = screen.getByRole("group", { name: "Pedidos pendentes" });
    expect(within(grupo).getByText("5")).toBeInTheDocument();
    expect(within(grupo).getByText("pagos aguardando preparo")).toBeInTheDocument();
    expect(within(grupo).getByRole("link", { name: /Ver pedidos/ })).toHaveAttribute(
      "href",
      "/admin/pedidos?status=pago",
    );
  });

  it("Configurações de entrega é um atalho em cartão, com apoio, no fim", async () => {
    await abrir();

    const atalho = screen.getByRole("link", { name: /Configurações de entrega/ });
    expect(atalho).toHaveAttribute("href", "/admin/entrega");
    expect(atalho).toHaveTextContent("Origem, frete e raio de entrega");
    expect(atalho.className).toContain("border-2");
  });

  it("leva a Pedidos em números por um atalho no fim, junto da entrega (LB-78)", async () => {
    render(await Admin());

    const atalho = screen.getByRole("link", { name: /Pedidos em números/ });
    expect(atalho).toHaveAttribute("href", "/admin/numeros");
    expect(atalho).toHaveTextContent("Pedidos por status e cervejas mais pedidas");
    expect(atalho).toHaveClass("min-h-14");
    const entrega = screen.getByRole("link", { name: /Configurações de entrega/ });
    expect(entrega.compareDocumentPosition(atalho) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
  });

  it("os quatro cartões ficam numa grade 2x2 desde o celular", async () => {
    await abrir();

    const grade = screen.getByRole("group", { name: "Pedidos de hoje" }).parentElement;
    expect(grade?.className).toContain("grid-cols-2");
    expect(grade?.className).not.toContain("grid-cols-1");
  });

  it("só os alertas ganham destaque: sem estoque baixo nem pendentes, nada fica em âmbar", async () => {
    buscar.mockResolvedValue({
      tipo: "ok",
      resumo: resumo({ cervejasComEstoqueBaixo: 0, pedidosPagosAguardandoPreparo: 0 }),
    });
    estoque.mockResolvedValue({ tipo: "ok", itens: [] });
    await abrir();

    expect(document.querySelector("main .text-aviso")).toBeNull();
  });

  it("com estoque baixo e pendentes, os dois cartões de alerta ficam em âmbar", async () => {
    await abrir();

    expect(screen.getByRole("link", { name: /Estoque baixo/ }).className).toContain("border-aviso");
    expect(screen.getByRole("group", { name: "Pedidos pendentes" }).className).toContain(
      "border-aviso",
    );
  });

  it("Ver pedidos é um botão preenchido", async () => {
    await abrir();

    expect(screen.getByRole("link", { name: /Ver pedidos/ }).className).toContain("bg-primaria");
  });

  it("erro ao carregar mostra o aviso e Tentar de novo", async () => {
    buscar.mockResolvedValue({ tipo: "erro" });
    await abrir();

    expect(screen.getByText("Não foi possível carregar o resumo.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tentar de novo" })).toHaveAttribute("href", "/admin");
    expect(screen.getByRole("link", { name: "Tentar de novo" })).toHaveAttribute(
      "data-tentar-de-novo",
    );
    // O aviso é só o texto: o link de retry fica fora do role=alert.
    const alertaDaFalha = screen.getByRole("alert");
    expect(alertaDaFalha).toHaveTextContent("Não foi possível carregar");
    expect(alertaDaFalha.querySelector("a")).toBeNull();
  });
});
