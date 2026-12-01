import { render, screen } from "@testing-library/react";
import { Mail } from "lucide-react";
import { describe, expect, it } from "vitest";
import { Campo } from "./campo";

function renderizar(erro?: string) {
  render(<Campo id="email" rotulo="E-mail" icone={Mail} erro={erro} />);
  return screen.getByTestId("campo-contorno");
}

describe("Campo", () => {
  it("traz o campo de digitar, com o nome do rótulo, dentro do contorno", () => {
    const contorno = renderizar();

    expect(contorno).toContainElement(screen.getByRole("textbox", { name: "E-mail" }));
  });

  it("tem contorno visível com a cor do token borda-campo, para parecer um lugar de digitar", () => {
    expect(renderizar()).toHaveClass("border", "border-borda-campo");
  });

  it("ganha um destaque de foco distinto da borda em repouso", () => {
    expect(renderizar()).toHaveClass("focus-within:border-primaria", "focus-within:ring-2");
  });
});

describe("Campo com rótulo acima (desenho do cadastro)", () => {
  it("põe o ícone e o rótulo fora do contorno e marca o obrigatório sem mudar o nome acessível", () => {
    render(<Campo id="nome" rotulo="Nome completo" icone={Mail} rotuloAcima obrigatorio />);

    const contorno = screen.getByTestId("campo-contorno");
    const campo = screen.getByRole("textbox", { name: "Nome completo" });
    expect(contorno).toContainElement(campo);
    expect(contorno).not.toContainElement(screen.getByText("Nome completo"));
    expect(screen.getByText("*")).toHaveAttribute("aria-hidden", "true");
    expect(campo).toBeRequired();
  });
});
