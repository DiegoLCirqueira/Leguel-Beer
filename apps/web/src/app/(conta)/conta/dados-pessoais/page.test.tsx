import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken, buscar } = vi.hoisted(() => ({ lerToken: vi.fn(), buscar: vi.fn() }));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken }));
vi.mock("@/lib/conta/buscar-perfil", () => ({ buscarPerfil: buscar }));
vi.mock("./actions", () => ({ salvarDadosPessoaisAction: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (d: string) => {
    throw new Error(`REDIRECT:${d}`);
  },
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

import DadosPessoais from "./page";

const perfil = {
  id: "0f8fad5b-d9cb-469f-a165-70867728950e",
  email: "ana@exemplo.com",
  nome: "Ana Souza",
  telefone: null,
  dataNascimento: null,
  papel: "cliente",
  aceite: { termosVersao: "1", privacidadeVersao: "1", aceitoEm: "2026-11-01T10:00:00.000Z" },
};
const abrir = async (consulta: { retorno?: string } = {}) =>
  render(await DadosPessoais({ searchParams: Promise.resolve(consulta) }));

beforeEach(() => {
  lerToken.mockResolvedValue("tok");
  buscar.mockResolvedValue({ tipo: "ok", perfil });
});

describe("/conta/dados-pessoais", () => {
  it("sem sessão leva a entrar e volta para dados pessoais", async () => {
    lerToken.mockResolvedValue(undefined);

    await expect(abrir()).rejects.toThrow("REDIRECT:/entrar?retorno=%2Fconta%2Fdados-pessoais");
  });

  it("API respondendo 401 também leva a entrar", async () => {
    buscar.mockResolvedValue({ tipo: "sem-sessao" });

    await expect(abrir()).rejects.toThrow("REDIRECT:/entrar");
  });

  it("mostra o título, o apoio e o formulário com o perfil", async () => {
    await abrir();

    expect(screen.getByRole("heading", { level: 1, name: "Dados pessoais" })).toBeInTheDocument();
    expect(screen.getByText("Revise e edite suas informações pessoais.")).toBeInTheDocument();
    expect(screen.getByLabelText("Nome completo")).toHaveValue("Ana Souza");
    expect(screen.getByLabelText("E-mail")).toHaveValue("ana@exemplo.com");
  });

  it("o retorno interno vira o destino do Cancelar; o externo é ignorado", async () => {
    await abrir({ retorno: "/checkout" });
    expect(screen.getByRole("link", { name: "Cancelar" })).toHaveAttribute("href", "/checkout");
  });

  it("retorno de fora do site cai em /conta", async () => {
    await abrir({ retorno: "https://mal.exemplo/x" });

    expect(screen.getByRole("link", { name: "Cancelar" })).toHaveAttribute("href", "/conta");
  });

  it("erro ao carregar mostra o aviso com Tentar de novo, sem formulário", async () => {
    buscar.mockResolvedValue({ tipo: "erro" });
    await abrir();

    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar seus dados");
    expect(screen.getByRole("link", { name: "Tentar de novo" })).toHaveAttribute(
      "href",
      "/conta/dados-pessoais",
    );
    expect(screen.getByRole("alert").querySelector("a")).toBeNull();
    expect(screen.queryByLabelText("Nome completo")).toBeNull();
  });
});
