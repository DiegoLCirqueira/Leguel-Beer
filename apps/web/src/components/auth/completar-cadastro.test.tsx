import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { CompletarCadastro } from "./completar-cadastro";

it("foca o primeiro inválido após renderizar o erro e exige aceite", async () => {
  const completar = vi.fn();
  render(<CompletarCadastro nomeInicial="" completar={completar} sair={vi.fn()} />);
  const nome = screen.getByLabelText(/Nome completo/);
  const invalidAtFocus = vi.fn(() => nome.getAttribute("aria-invalid"));
  nome.addEventListener("focus", invalidAtFocus);
  await userEvent.click(screen.getByRole("button", { name: "Completar cadastro" }));
  expect(nome).toHaveFocus();
  expect(invalidAtFocus).toHaveReturnedWith("true");
  expect(screen.getByRole("checkbox")).toBeRequired();
  expect(completar).not.toHaveBeenCalled();
});

it("foca o primeiro campo com erro do servidor após habilitar o formulário", async () => {
  const completar = vi
    .fn()
    .mockResolvedValue({ tipo: "invalido", erros: { dataNascimento: "Data recusada" } });
  render(<CompletarCadastro nomeInicial="Ana Silva" completar={completar} sair={vi.fn()} />);
  const nascimento = screen.getByLabelText(/Data de nascimento/);
  fireEvent.change(nascimento, { target: { value: "01/01/1990" } });
  await userEvent.click(screen.getByRole("checkbox"));
  await userEvent.click(screen.getByRole("button", { name: "Completar cadastro" }));
  await waitFor(() => expect(nascimento).toHaveFocus());
  expect(nascimento).toBeEnabled();
  expect(nascimento).toHaveAccessibleDescription("Data recusada");
});
