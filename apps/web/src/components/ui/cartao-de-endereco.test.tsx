import type { EnderecoResposta } from "@leguele/shared";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CartaoDeEndereco } from "./cartao-de-endereco";

const casa: EnderecoResposta = {
  id: "e1",
  apelido: "Casa",
  cep: "57035000",
  rua: "Avenida Fernandes Lima",
  numero: "100",
  bairro: "Farol",
  cidade: "Maceió",
  uf: "AL",
  padrao: false,
  foraDaArea: false,
};

describe("CartaoDeEndereco", () => {
  it("mostra apelido, rua e número, bairro e cidade, e o CEP com máscara", () => {
    render(<CartaoDeEndereco endereco={casa} />);

    expect(screen.getByRole("heading", { name: "Casa" })).toBeInTheDocument();
    expect(screen.getByText("Avenida Fernandes Lima, 100")).toBeInTheDocument();
    expect(screen.getByText("Farol, Maceió – AL")).toBeInTheDocument();
    expect(screen.getByText("CEP: 57035-000")).toBeInTheDocument();
  });

  it("sem apelido, o título é 'Endereço'", () => {
    render(<CartaoDeEndereco endereco={{ ...casa, apelido: undefined }} />);

    expect(screen.getByRole("heading", { name: "Endereço" })).toBeInTheDocument();
  });

  it("mostra o selo 'Principal' (e não 'Padrão') só no endereço principal", () => {
    const { rerender } = render(<CartaoDeEndereco endereco={casa} />);
    expect(screen.queryByText("Principal")).not.toBeInTheDocument();

    rerender(<CartaoDeEndereco endereco={{ ...casa, padrao: true }} />);
    expect(screen.getByText("Principal")).toBeInTheDocument();
    expect(screen.queryByText("Padrão")).not.toBeInTheDocument();
  });

  it("as ações ficam à direita, separadas do endereço por um fio", () => {
    render(<CartaoDeEndereco endereco={casa} acoes={<button type="button">Excluir</button>} />);

    const lateral = screen.getByRole("button", { name: "Excluir" }).closest("[data-acoes]");
    expect(lateral).not.toBeNull();
    expect(lateral).toHaveClass("border-l");
  });

  it("mostra o selo 'Fora da área' só quando o endereço está fora da área", () => {
    const { rerender } = render(<CartaoDeEndereco endereco={casa} />);
    expect(screen.queryByText("Fora da área")).not.toBeInTheDocument();

    rerender(<CartaoDeEndereco endereco={{ ...casa, foraDaArea: true }} />);
    expect(screen.getByText("Fora da área")).toBeInTheDocument();
  });

  it("mostra as ações recebidas dentro do cartão", () => {
    render(<CartaoDeEndereco endereco={casa} acoes={<button type="button">Excluir</button>} />);

    expect(screen.getByRole("button", { name: "Excluir" })).toBeInTheDocument();
  });
});
