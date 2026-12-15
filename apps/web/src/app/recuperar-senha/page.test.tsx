import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import RecuperarSenha from "./page";

describe("/recuperar-senha", () => {
  it("mostra o título, o texto do Figma, o logo, o voltar e o formulário, sem rodapé", () => {
    render(<RecuperarSenha />);

    expect(screen.getByRole("heading", { level: 1, name: "Recuperar Senha" })).toBeInTheDocument();
    expect(
      screen.getByText("Informe seu e-mail para receber um link de redefinição de senha."),
    ).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Leguelé Beer" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voltar" })).toHaveAttribute("href", "/entrar");
    expect(screen.getByRole("button", { name: "Enviar link de recuperação" })).toBeInTheDocument();
    expect(screen.queryByRole("contentinfo")).not.toBeInTheDocument();
  });

  it("só o logo é imagem com descrição", () => {
    render(<RecuperarSenha />);

    expect(screen.getAllByRole("img")).toHaveLength(1);
  });
});
