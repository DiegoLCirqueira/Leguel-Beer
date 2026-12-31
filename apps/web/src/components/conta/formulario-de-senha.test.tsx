import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { FormularioDeSenha } from "./formulario-de-senha";

const atual = () => screen.getByLabelText("Senha atual");
const nova = () => screen.getByLabelText("Nova senha");
const confirmar = () => screen.getByLabelText("Confirmar nova senha");
const salvar = () => screen.getByRole("button", { name: "Salvar nova senha" });
const preencher = async () => {
  await userEvent.type(atual(), "senha-antiga");
  await userEvent.type(nova(), "senha-nova-1");
  await userEvent.type(confirmar(), "senha-nova-1");
};

describe("FormularioDeSenha", () => {
  it("sem JavaScript o envio nativo usa POST para manter as senhas fora da URL", () => {
    const html = renderToStaticMarkup(<FormularioDeSenha trocar={vi.fn()} />);
    const documento = new DOMParser().parseFromString(html, "text/html");
    const botao = documento.querySelector<HTMLButtonElement>('button[type="submit"]');

    expect(botao?.form?.method).toBe("post");
    expect(botao?.hasAttribute("formmethod")).toBe(false);
  });

  it("três campos de senha, para o gerenciador, com mostrar e o atalho de quem esqueceu", async () => {
    render(<FormularioDeSenha trocar={vi.fn()} />);

    expect(atual()).toHaveAttribute("autocomplete", "current-password");
    expect(nova()).toHaveAttribute("autocomplete", "new-password");
    expect(confirmar()).toHaveAttribute("autocomplete", "new-password");
    for (const campo of [atual(), nova(), confirmar()]) {
      expect(campo).toHaveAttribute("type", "password");
    }
    await userEvent.click(screen.getAllByRole("button", { name: /mostrar/i })[0]!);
    expect(atual()).toHaveAttribute("type", "text");
    expect(screen.getByRole("link", { name: "Esqueci minha senha" })).toHaveAttribute(
      "href",
      "/recuperar-senha",
    );
  });

  it("no sucesso avisa em role=status e esvazia os três campos", async () => {
    const trocar = vi.fn().mockResolvedValue({ tipo: "ok" });
    render(<FormularioDeSenha trocar={trocar} />);

    await preencher();
    await userEvent.click(salvar());

    expect(trocar).toHaveBeenCalledWith({
      senhaAtual: "senha-antiga",
      senha: "senha-nova-1",
      confirmacao: "senha-nova-1",
    });
    expect(await screen.findByRole("status")).toHaveTextContent("Senha alterada.");
    for (const campo of [atual(), nova(), confirmar()]) expect(campo).toHaveValue("");
  });

  it("erro por campo: mostra a mensagem e leva o foco ao primeiro", async () => {
    const trocar = vi.fn().mockResolvedValue({
      tipo: "invalido",
      erros: { senhaAtual: "Senha atual incorreta." },
    });
    render(<FormularioDeSenha trocar={trocar} />);

    await preencher();
    await userEvent.click(salvar());

    expect(await screen.findByText("Senha atual incorreta.")).toBeInTheDocument();
    expect(atual()).toHaveFocus();
    expect(atual()).toHaveAttribute("aria-invalid", "true");
    expect(screen.queryByRole("status")).toBeNull();
  });

  it.each([
    ["limite", "Muitas tentativas. Aguarde um minuto e tente de novo."],
    ["erro", "Não foi possível concluir agora. Tente de novo em instantes."],
  ])("falha '%s' avisa em role=alert", async (tipo, mensagem) => {
    render(<FormularioDeSenha trocar={vi.fn().mockResolvedValue({ tipo })} />);

    await preencher();
    await userEvent.click(salvar());

    expect(await screen.findByRole("alert")).toHaveTextContent(mensagem);
  });

  it("falha de rede também avisa", async () => {
    render(<FormularioDeSenha trocar={vi.fn().mockRejectedValue(new Error("rede"))} />);

    await preencher();
    await userEvent.click(salvar());

    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível concluir agora.");
  });

  it("nova igual à atual é barrada no próprio formulário, sem enviar", async () => {
    const trocar = vi.fn();
    render(<FormularioDeSenha trocar={trocar} />);

    await userEvent.type(atual(), "senha-antiga");
    await userEvent.type(nova(), "senha-antiga");
    await userEvent.type(confirmar(), "senha-antiga");
    await userEvent.click(salvar());

    expect(screen.getByText("A nova senha precisa ser diferente da atual.")).toBeInTheDocument();
    expect(nova()).toHaveFocus();
    expect(trocar).not.toHaveBeenCalled();
  });

  it("não envia duas vezes enquanto salva", async () => {
    const trocar = vi.fn(() => new Promise<never>(() => {}));
    render(<FormularioDeSenha trocar={trocar} />);

    await preencher();
    const form = salvar().closest("form")!;
    // Dois envios antes de a tela redesenhar: o botão ainda não está desabilitado.
    act(() => {
      fireEvent.submit(form);
      fireEvent.submit(form);
    });

    expect(trocar).toHaveBeenCalledTimes(1);
  });
});
