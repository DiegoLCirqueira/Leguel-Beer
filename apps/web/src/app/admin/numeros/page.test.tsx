import { STATUS_DO_PEDIDO, type NumerosDoAdmin } from "@leguele/shared";
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken, buscar, redirecionar } = vi.hoisted(() => ({
  lerToken: vi.fn(),
  buscar: vi.fn(),
  redirecionar: vi.fn((destino: string) => {
    throw new Error(`REDIRECT:${destino}`);
  }),
}));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken }));
vi.mock("@/lib/admin/buscar-numeros", () => ({ buscarNumerosDoAdmin: buscar }));
vi.mock("next/navigation", () => ({ redirect: redirecionar }));

import Numeros, { metadata } from "./page";

const quantidades: Record<string, number> = { pago: 4, entregue: 2, cancelado: 1 };
const numeros: NumerosDoAdmin = {
  dias: 7,
  totalDePedidos: 7,
  porStatus: STATUS_DO_PEDIDO.map((status) => ({ status, quantidade: quantidades[status] ?? 0 })),
  maisPedidas: [
    { cervejaId: "c1", nome: "Maré Alta", unidades: 9 },
    { cervejaId: "c2", nome: "Avermelhou", unidades: 1 },
  ],
};
const abrir = async (dias?: string | string[]) =>
  render(await Numeros({ searchParams: Promise.resolve(dias === undefined ? {} : { dias }) }));
const periodo = (name: string) => screen.getByRole("link", { name });
const linhas = (nome: string) =>
  within(screen.getByRole("list", { name: nome }))
    .getAllByRole("listitem")
    .map((li) => li.textContent);

beforeEach(() => {
  vi.clearAllMocks();
  lerToken.mockResolvedValue("t1");
  buscar.mockResolvedValue({ tipo: "ok", numeros });
});

describe("/admin/numeros (LB-78)", () => {
  it("tem título, fica fora dos buscadores e abre em 7 dias", async () => {
    await abrir();

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Pedidos em números");
    expect(metadata.robots).toEqual({ index: false });
    expect(buscar).toHaveBeenCalledWith("t1", 7);
    expect(periodo("7 dias")).toHaveAttribute("aria-current", "page");
    expect(periodo("7 dias")).toHaveAttribute("href", "/admin/numeros");
    expect(periodo("30 dias")).not.toHaveAttribute("aria-current");
    expect(periodo("30 dias")).toHaveAttribute("href", "/admin/numeros?dias=30");
    expect(periodo("30 dias")).toHaveClass("min-h-11");
  });

  it("?dias=30 pede e marca 30 dias", async () => {
    await abrir("30");

    expect(buscar).toHaveBeenCalledWith("t1", 30);
    expect(periodo("30 dias")).toHaveAttribute("aria-current", "page");
  });

  it.each([["1"], ["abc"], [["30", "7"]]])("valor inválido %s mostra 7 dias", async (dias) => {
    await abrir(dias);

    expect(buscar).toHaveBeenCalledWith("t1", 7);
  });

  it("mostra o total, os seis status na ordem do fluxo e as mais pedidas", async () => {
    await abrir();

    expect(screen.getByText("7 pedidos")).toBeInTheDocument();
    expect(linhas("Pedidos por status")).toEqual([
      "Aguardando pagamento0",
      "Pago4",
      "Em preparo0",
      "Saiu para entrega0",
      "Entregue2",
      "Cancelado1",
    ]);
    expect(linhas("Cervejas mais pedidas")).toEqual(["Maré Alta9 unidades", "Avermelhou1 unidade"]);
  });

  it("um pedido no singular e período sem cervejas", async () => {
    buscar.mockResolvedValue({
      tipo: "ok",
      numeros: { ...numeros, totalDePedidos: 1, maisPedidas: [] },
    });

    await abrir();

    expect(screen.getByText("1 pedido")).toBeInTheDocument();
    expect(screen.getByText("Nenhuma cerveja pedida neste período.")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Cervejas mais pedidas" })).toBeNull();
  });

  it("na falha avisa e o Tentar de novo mantém o período", async () => {
    buscar.mockResolvedValue({ tipo: "erro" });

    await abrir("30");

    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar os números.");
    const tentar = screen.getByRole("link", { name: "Tentar de novo" });
    expect(tentar).toHaveAttribute("href", "/admin/numeros?dias=30");
    expect(tentar).toHaveAttribute("data-tentar-de-novo");
  });

  it.each([
    ["sem token", () => lerToken.mockResolvedValue(undefined)],
    ["sessão recusada", () => buscar.mockResolvedValue({ tipo: "sem-sessao" })],
  ])("%s leva a entrar e volta aos números", async (_nome, preparar) => {
    preparar();

    await expect(abrir()).rejects.toThrow("REDIRECT:/entrar?retorno=%2Fadmin%2Fnumeros");
  });
});
