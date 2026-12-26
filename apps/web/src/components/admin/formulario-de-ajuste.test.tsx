import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { ajustar, atualizar } = vi.hoisted(() => ({ ajustar: vi.fn(), atualizar: vi.fn() }));
vi.mock("@/app/admin/estoque/[cervejaId]/actions", () => ({ ajustarEstoqueAction: ajustar }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: atualizar }) }));

import { FormularioDeAjuste } from "./formulario-de-ajuste";

const registrar = async () => {
  await userEvent.type(screen.getByLabelText(/Quantidade/), "5");
  await userEvent.type(screen.getByLabelText(/Motivo/), "Produção do lote");
  await userEvent.click(screen.getByRole("button", { name: "Registrar ajuste" }));
};

beforeEach(() => vi.clearAllMocks());

describe("FormularioDeAjuste: falhas do servidor", () => {
  it("o limite de escritas pede para esperar um minuto, sem apagar o que foi digitado", async () => {
    ajustar.mockResolvedValue({ tipo: "limite" });
    render(<FormularioDeAjuste cervejaId="c1" />);

    await registrar();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Muitas tentativas. Aguarde um minuto e tente de novo.",
    );
    expect(screen.getByLabelText(/Quantidade/)).toHaveValue("5");
    expect(atualizar).not.toHaveBeenCalled();
  });

  it("erro genérico segue pedindo para tentar de novo", async () => {
    ajustar.mockResolvedValue({ tipo: "erro" });
    render(<FormularioDeAjuste cervejaId="c1" />);

    await registrar();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível registrar o ajuste. Tente de novo.",
    );
  });
});

describe("FormularioDeAjuste: erro de campo anunciado e com foco", () => {
  it("quantidade inválida: o foco vai à quantidade, que aponta para a mensagem de erro", async () => {
    render(<FormularioDeAjuste cervejaId="c1" />);

    await userEvent.click(screen.getByRole("button", { name: "Registrar ajuste" }));

    const campo = screen.getByLabelText(/Quantidade/);
    expect(campo).toHaveFocus();
    expect(campo).toHaveAttribute("aria-invalid", "true");
    expect(campo).toHaveAccessibleDescription("Informe uma quantidade inteira diferente de zero.");
  });

  it("perda sem motivo: o foco vai ao motivo, que aponta para a mensagem de erro", async () => {
    render(<FormularioDeAjuste cervejaId="c1" />);
    await userEvent.selectOptions(screen.getByLabelText("Tipo"), "perda");
    await userEvent.type(screen.getByLabelText(/Quantidade/), "2");

    await userEvent.click(screen.getByRole("button", { name: "Registrar ajuste" }));

    const campo = screen.getByLabelText(/Motivo/);
    expect(campo).toHaveFocus();
    expect(campo).toHaveAccessibleDescription("Informe o motivo.");
  });
});
