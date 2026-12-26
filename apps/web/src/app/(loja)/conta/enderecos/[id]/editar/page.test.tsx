import type { EnderecoResposta } from "@leguele/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken, buscar, empurrar } = vi.hoisted(() => ({
  lerToken: vi.fn(),
  buscar: vi.fn(),
  empurrar: vi.fn(),
}));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken }));
vi.mock("@/lib/enderecos/buscar", () => ({ buscarEnderecos: buscar }));
vi.mock("../../actions", () => ({ buscarCepAction: vi.fn(), salvarEnderecoAction: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (d: string) => {
    throw new Error(`REDIRECT:${d}`);
  },
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
  useRouter: () => ({ push: empurrar }),
}));

import EditarEndereco from "./page";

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
const trabalho: EnderecoResposta = { ...casa, id: "e2", apelido: "Trabalho", padrao: false };
const abrir = async (id = "e2") =>
  render(await EditarEndereco({ params: Promise.resolve({ id }) }));

describe("/conta/enderecos/[id]/editar", () => {
  beforeEach(() => {
    lerToken.mockResolvedValue("tok");
    buscar.mockResolvedValue({ tipo: "ok", enderecos: [casa, trabalho] });
    empurrar.mockReset();
  });

  it("sem sessão leva a entrar e volta para a edição", async () => {
    lerToken.mockResolvedValue(undefined);

    await expect(abrir()).rejects.toThrow(
      "REDIRECT:/entrar?retorno=%2Fconta%2Fenderecos%2Fe2%2Feditar",
    );
  });

  it("endereço que não é da conta dá página não encontrada", async () => {
    await expect(abrir("e9")).rejects.toThrow("NOT_FOUND");
  });

  it("mostra o título Editar Endereço e o formulário com os dados do endereço", async () => {
    await abrir();

    expect(screen.getByRole("heading", { level: 1, name: "Editar Endereço" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Apelido do endereço" })).toHaveValue("Trabalho");
    expect(screen.getByLabelText("Número")).toHaveValue("100");
    expect(
      screen.getByRole("checkbox", { name: "Definir como endereço principal" }),
    ).not.toBeChecked();
  });

  it("Cancelar volta para a lista", async () => {
    await abrir();

    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(empurrar).toHaveBeenCalledWith("/conta/enderecos");
  });

  it("erro ao carregar a lista mostra o aviso com Tentar de novo", async () => {
    buscar.mockResolvedValue({ tipo: "erro" });
    await abrir();

    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar este endereço");
    expect(screen.getByRole("link", { name: "Tentar de novo" })).toHaveAttribute(
      "href",
      "/conta/enderecos/e2/editar",
    );
    expect(screen.getByRole("alert").querySelector("a")).toBeNull();
  });
});
