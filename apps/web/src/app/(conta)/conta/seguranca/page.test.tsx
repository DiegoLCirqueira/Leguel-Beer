import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken, redirecionar } = vi.hoisted(() => ({
  lerToken: vi.fn(),
  redirecionar: vi.fn((destino: string) => {
    throw new Error(`REDIRECT:${destino}`);
  }),
}));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken }));
vi.mock("next/navigation", () => ({ redirect: redirecionar }));
vi.mock("./actions", () => ({ trocarSenhaAction: vi.fn() }));

import Seguranca, { metadata } from "./page";

beforeEach(() => lerToken.mockResolvedValue("t1"));

describe("/conta/seguranca", () => {
  it("tem o título e o formulário de senha, fora dos buscadores", async () => {
    render(await Seguranca());

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Segurança");
    expect(screen.getByLabelText("Senha atual")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Salvar nova senha" })).toBeInTheDocument();
    expect(metadata.robots).toEqual({ index: false });
  });

  it("sem sessão leva a entrar e volta à Segurança", async () => {
    lerToken.mockResolvedValue(undefined);

    await expect(Seguranca()).rejects.toThrow("REDIRECT:/entrar?retorno=%2Fconta%2Fseguranca");
  });
});
