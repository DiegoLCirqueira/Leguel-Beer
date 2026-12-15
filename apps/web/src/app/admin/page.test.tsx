import type { ResumoDoAdmin } from "@leguele/shared";
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken, buscar } = vi.hoisted(() => ({ lerToken: vi.fn(), buscar: vi.fn() }));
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
  });

  it("sem sessão leva a entrar e volta ao admin", async () => {
    lerToken.mockResolvedValue(undefined);

    await expect(abrir()).rejects.toThrow("REDIRECT:/entrar?retorno=%2Fadmin");
  });

  it("mostra o título Painel e o apoio", async () => {
    await abrir();

    expect(screen.getByRole("heading", { level: 1, name: "Painel" })).toBeInTheDocument();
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

  it("tem o link Configurações de entrega no fim", async () => {
    await abrir();

    expect(screen.getByRole("link", { name: "Configurações de entrega" })).toHaveAttribute(
      "href",
      "/admin/entrega",
    );
  });

  it("erro ao carregar mostra o aviso e Tentar de novo", async () => {
    buscar.mockResolvedValue({ tipo: "erro" });
    await abrir();

    expect(screen.getByText("Não foi possível carregar o resumo.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tentar de novo" })).toHaveAttribute("href", "/admin");
  });
});
