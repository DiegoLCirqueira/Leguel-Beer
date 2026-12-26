import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken, buscar } = vi.hoisted(() => ({ lerToken: vi.fn(), buscar: vi.fn() }));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken }));
vi.mock("@/lib/pedidos/buscar", () => ({ buscarPedido: buscar }));
vi.mock("next/navigation", () => ({
  redirect: (destino: string) => {
    throw new Error(`REDIRECT:${destino}`);
  },
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));

import PedidoConfirmado from "./page";

const ID = "6f1c2d3e-4a5b-4c6d-8e7f-0a1b2c3d4e5f";
const pedido = (status: string) => ({
  id: ID,
  numero: "#LB482731",
  status,
  criadoEm: "2026-12-04T10:00:00.000Z",
  validoAte: "2026-12-04T10:30:00.000Z",
  pagamento: { tipo: "pix" },
  itens: [{ cervejaId: "a", nome: "Maré Alta", precoCentavos: 3200, quantidade: 2 }],
  subtotalCentavos: 6400,
  freteCentavos: 0,
  totalCentavos: 6400,
  historico: [],
});
const abrir = () => PedidoConfirmado({ params: Promise.resolve({ id: ID }) });

describe("/pedido/[id]/confirmado", () => {
  beforeEach(() => {
    lerToken.mockResolvedValue("token-1");
    buscar.mockResolvedValue({ tipo: "ok", pedido: pedido("pago") });
  });

  it("sem sessão, leva a entrar e volta à confirmação", async () => {
    lerToken.mockResolvedValue(undefined);

    await expect(abrir()).rejects.toThrow(
      `REDIRECT:/entrar?retorno=${encodeURIComponent(`/pedido/${ID}/confirmado`)}`,
    );
  });

  it("pedido pago mostra Pagamento confirmado", async () => {
    render(await abrir());

    expect(screen.getByRole("heading", { name: "Pagamento confirmado" })).toBeVisible();
  });

  it.each(["em-preparo", "saiu-para-entrega", "entregue"])("%s também mostra", async (status) => {
    buscar.mockResolvedValue({ tipo: "ok", pedido: pedido(status) });

    render(await abrir());

    expect(screen.getByRole("heading", { name: "Pagamento confirmado" })).toBeVisible();
  });

  it.each(["aguardando-pagamento", "cancelado"])("%s leva a Meus pedidos", async (status) => {
    buscar.mockResolvedValue({ tipo: "ok", pedido: pedido(status) });

    await expect(abrir()).rejects.toThrow("REDIRECT:/conta/pedidos");
  });

  it("pedido alheio ou inexistente é 404, sem desvio", async () => {
    buscar.mockResolvedValue({ tipo: "nao-encontrado" });

    await expect(abrir()).rejects.toThrow("NOT_FOUND");
  });

  it("erro da API mostra o aviso com 'Tentar de novo'", async () => {
    buscar.mockResolvedValue({ tipo: "erro" });

    render(await abrir());

    expect(screen.getByRole("alert")).toBeVisible();
    expect(screen.getByRole("link", { name: "Tentar de novo" })).toBeVisible();
    expect(screen.getByRole("alert").querySelector("a")).toBeNull();
  });
});
