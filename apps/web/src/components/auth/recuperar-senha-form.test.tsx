import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { ResultadoPedido } from "@/lib/auth/recuperar-senha";
import { RecuperarSenhaForm } from "./recuperar-senha-form";

const renderizar = (resultado: ResultadoPedido = { tipo: "enviado" }) => {
  const pedir = vi.fn().mockResolvedValue(resultado);
  render(<RecuperarSenhaForm pedir={pedir} />);
  return pedir;
};

describe("RecuperarSenhaForm", () => {
  it("sem JavaScript o envio nativo usa POST para manter os dados pessoais fora da URL", () => {
    const html = renderToStaticMarkup(<RecuperarSenhaForm pedir={vi.fn()} />);
    const documento = new DOMParser().parseFromString(html, "text/html");
    const botao = documento.querySelector<HTMLButtonElement>('button[type="submit"]');

    expect(botao?.form?.method).toBe("post");
    expect(botao?.hasAttribute("formmethod")).toBe(false);
  });

  it("mostra o campo com asterisco, o botão com o envio e o 'Lembrou sua senha? Entrar'", () => {
    renderizar();

    expect(screen.getByLabelText("E-mail")).toHaveAttribute(
      "placeholder",
      "Ex.: seuemail@email.com",
    );
    expect(screen.getByLabelText("E-mail")).toBeRequired();
    expect(screen.getByRole("button", { name: "Enviar link de recuperação" })).toBeInTheDocument();
    expect(screen.getByText("Lembrou sua senha?")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Entrar" })).toHaveAttribute("href", "/entrar");
    expect(screen.queryByRole("link", { name: "Voltar para o login" })).toBeNull();
  });

  it("não mostra os avisos de caixa de entrada, validade e suporte (saíram do design)", () => {
    renderizar();

    expect(screen.queryByText("Verifique sua caixa de entrada")).toBeNull();
    expect(screen.queryByText("O link tem validade")).toBeNull();
    expect(screen.queryByText("Precisa de ajuda?")).toBeNull();
  });

  it("e-mail inválido mostra a mensagem junto do campo, foca nele e não envia", async () => {
    const pedir = renderizar();
    await userEvent.type(screen.getByLabelText("E-mail"), "ana@");

    await userEvent.click(screen.getByRole("button", { name: "Enviar link de recuperação" }));

    expect(screen.getByLabelText("E-mail")).toHaveAccessibleDescription(
      "Informe um e-mail válido.",
    );
    expect(screen.getByLabelText("E-mail")).toHaveFocus();
    expect(pedir).not.toHaveBeenCalled();
  });

  it("envia o e-mail e mostra o aviso genérico de envio", async () => {
    const pedir = renderizar();
    await userEvent.type(screen.getByLabelText("E-mail"), "ana@exemplo.com");

    await userEvent.click(screen.getByRole("button", { name: "Enviar link de recuperação" }));

    expect(pedir).toHaveBeenCalledWith({ email: "ana@exemplo.com" });
    const cartao = await screen.findByRole("status");
    expect(cartao).toHaveTextContent("E-mail enviado!");
    expect(cartao).toHaveTextContent(
      "Se houver uma conta com esse e-mail, você vai receber o link em instantes. Verifique sua caixa de entrada e também o spam.",
    );
  });

  it("o erro inesperado mostra o aviso sem apagar o e-mail", async () => {
    renderizar({ tipo: "erro" });
    await userEvent.type(screen.getByLabelText("E-mail"), "ana@exemplo.com");

    await userEvent.click(screen.getByRole("button", { name: "Enviar link de recuperação" }));

    expect(
      await screen.findByText("Não foi possível concluir agora. Tente de novo em instantes."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("E-mail")).toHaveValue("ana@exemplo.com");
  });
});
