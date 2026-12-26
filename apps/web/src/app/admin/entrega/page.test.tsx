import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken, buscar } = vi.hoisted(() => ({ lerToken: vi.fn(), buscar: vi.fn() }));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken }));
vi.mock("@/lib/admin/entrega", () => ({ buscarEntrega: buscar }));
vi.mock("@/app/admin/entrega/actions", () => ({
  salvarEntregaAction: vi.fn(),
  simularEntregaAction: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  redirect: (d: string) => {
    throw new Error(`REDIRECT:${d}`);
  },
  useRouter: () => ({ refresh: vi.fn() }),
}));

import Entrega from "./page";

const configuracoes = {
  origem: { cep: "57035000", rua: "Rua A", numero: "10", bairro: "Centro", cidade: "Maceió" },
  taxaBaseCentavos: 500,
  valorPorKmCentavos: 150,
  raioMaximoKm: 20,
  freteGratisMinimoCentavos: 15000,
};
const abrir = async () => render(await Entrega());

beforeEach(() => {
  lerToken.mockResolvedValue("tok");
  buscar.mockResolvedValue({ tipo: "ok", configuracoes });
});

describe("/admin/entrega", () => {
  it("sem sessão leva a entrar e volta à entrega", async () => {
    lerToken.mockResolvedValue(undefined);
    await expect(abrir()).rejects.toThrow("REDIRECT:/entrar?retorno=%2Fadmin%2Fentrega");
  });

  it("API respondendo 401 também leva a entrar", async () => {
    buscar.mockResolvedValue({ tipo: "sem-sessao" });
    await expect(abrir()).rejects.toThrow("REDIRECT:/entrar?retorno=%2Fadmin%2Fentrega");
  });

  it("mostra título, formulário e simulador", async () => {
    await abrir();
    expect(
      screen.getByRole("heading", { level: 1, name: "Configurações de entrega" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Taxa base (R$)")).toHaveValue("5,00");
    expect(screen.getByRole("button", { name: "Simular" })).toBeInTheDocument();
    expect(screen.queryByRole("note")).toBeNull();
  });

  it("origem ainda não informada mostra o aviso", async () => {
    buscar.mockResolvedValue({ tipo: "ok", configuracoes: { ...configuracoes, origem: null } });
    await abrir();
    expect(screen.getByRole("note")).toHaveTextContent("A origem ainda não foi informada");
  });

  it("erro da API mostra a falha com tentar de novo e sem formulário", async () => {
    buscar.mockResolvedValue({ tipo: "erro" });
    await abrir();
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar");
    expect(screen.getByRole("link", { name: "Tentar de novo" })).toHaveAttribute(
      "href",
      "/admin/entrega",
    );
    expect(screen.getByRole("link", { name: "Tentar de novo" })).toHaveAttribute(
      "data-tentar-de-novo",
    );
    // O aviso é só o texto: o link de retry fica fora do role=alert.
    const alertaDaFalha = screen.getByRole("alert");
    expect(alertaDaFalha).toHaveTextContent("Não foi possível carregar");
    expect(alertaDaFalha.querySelector("a")).toBeNull();
    expect(screen.queryByLabelText("Taxa base (R$)")).toBeNull();
  });
});
