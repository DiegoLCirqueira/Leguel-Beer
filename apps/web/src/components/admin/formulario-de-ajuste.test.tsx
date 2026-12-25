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
