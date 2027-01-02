import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { NovaSenhaForm, type RespostaNovaSenha } from "./nova-senha-form";

const renderizar = (resposta: RespostaNovaSenha | void = undefined) => {
  const salvar = vi.fn().mockResolvedValue(resposta);
  render(<NovaSenhaForm salvar={salvar} />);
  return salvar;
};

async function preencher(senha = "nova-senha-123", confirmacao = "nova-senha-123") {
  await userEvent.type(screen.getByLabelText("Nova senha"), senha);
  await userEvent.type(screen.getByLabelText("Confirmar nova senha"), confirmacao);
}

describe("NovaSenhaForm", () => {
  it("sem JavaScript o envio nativo usa POST para manter a senha fora da URL", () => {
    const html = renderToStaticMarkup(<NovaSenhaForm salvar={vi.fn()} />);
    const documento = new DOMParser().parseFromString(html, "text/html");
    const botao = documento.querySelector<HTMLButtonElement>('button[type="submit"]');

    expect(botao?.form?.method).toBe("post");
    expect(botao?.hasAttribute("formmethod")).toBe(false);
  });

  it("mostra os dois campos com os placeholders, o olho e o botão Salvar nova senha", () => {
    renderizar();

    expect(screen.getByPlaceholderText("Digite sua nova senha")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Confirme sua nova senha")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Mostrar senha" })).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Salvar nova senha" })).toBeInTheDocument();
  });

  it("mostra as mensagens da senha curta e da confirmação diferente, sem enviar", async () => {
    const salvar = renderizar();
    await preencher("abc123", "abc123");
    await userEvent.click(screen.getByRole("button", { name: "Salvar nova senha" }));
    expect(screen.getByLabelText("Nova senha")).toHaveAccessibleDescription(
      "A senha precisa ter pelo menos 8 caracteres.",
    );

    await userEvent.clear(screen.getByLabelText("Nova senha"));
    await userEvent.clear(screen.getByLabelText("Confirmar nova senha"));
    await preencher("nova-senha-123", "outra-senha-123");
    await userEvent.click(screen.getByRole("button", { name: "Salvar nova senha" }));
    expect(screen.getByLabelText("Confirmar nova senha")).toHaveAccessibleDescription(
      "As senhas não conferem.",
    );
    expect(salvar).not.toHaveBeenCalled();
  });

  it("envia a senha e a confirmação", async () => {
    const salvar = renderizar();
    await preencher();

    await userEvent.click(screen.getByRole("button", { name: "Salvar nova senha" }));

    expect(salvar).toHaveBeenCalledWith({ senha: "nova-senha-123", confirmacao: "nova-senha-123" });
  });

  it("link que não vale mais mostra o aviso e a ação Pedir novo link", async () => {
    renderizar({ tipo: "link-invalido" });
    await preencher();

    await userEvent.click(screen.getByRole("button", { name: "Salvar nova senha" }));

    expect(await screen.findByText("Link inválido ou expirado")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Pedir novo link" })).toHaveAttribute(
      "href",
      "/recuperar-senha",
    );
  });

  it("o erro inesperado mostra o aviso sem apagar o que foi digitado", async () => {
    renderizar({ tipo: "erro" });
    await preencher();

    await userEvent.click(screen.getByRole("button", { name: "Salvar nova senha" }));

    expect(
      await screen.findByText("Não foi possível concluir agora. Tente de novo em instantes."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Nova senha")).toHaveValue("nova-senha-123");
  });

  it("senha que não foi salva depois de gastar o link pede um novo link", async () => {
    renderizar({ tipo: "senha-nao-salva" });
    await preencher();

    await userEvent.click(screen.getByRole("button", { name: "Salvar nova senha" }));

    expect(
      await screen.findByText("Não foi possível salvar a nova senha. Peça um novo link."),
    ).toBeInTheDocument();
    const aviso = screen.getByRole("alert");
    expect(aviso).toHaveTextContent("Não foi possível salvar a nova senha. Peça um novo link.");
    expect(aviso.querySelector("a")).toBeNull(); // o aviso é só o texto; o link fica fora
    expect(screen.getByRole("link", { name: "Pedir novo link" })).toHaveAttribute(
      "href",
      "/recuperar-senha",
    );
  });

  it("senha salva (a ação rejeita com o erro de redirect do Next) não mostra aviso nenhum", async () => {
    const salvar = renderizar();
    salvar.mockRejectedValue(
      Object.assign(new Error("NEXT_REDIRECT"), { digest: "NEXT_REDIRECT;push;/;307;" }),
    );
    await preencher();

    await userEvent.click(screen.getByRole("button", { name: "Salvar nova senha" }));

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Salvar nova senha" })).toBeEnabled(),
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("falha comum da ação (rede) mostra o aviso de erro", async () => {
    const salvar = renderizar();
    salvar.mockRejectedValue(new Error("rede"));
    await preencher();

    await userEvent.click(screen.getByRole("button", { name: "Salvar nova senha" }));

    expect(
      await screen.findByText("Não foi possível concluir agora. Tente de novo em instantes."),
    ).toBeInTheDocument();
  });

  it("o cartão de requisitos mostra só 'Mínimo de 8 caracteres', que ganha o visto com 8 ou mais", async () => {
    renderizar();

    const requisito = screen.getByText("Mínimo de 8 caracteres").closest("li");
    expect(screen.getByText("Requisitos da senha:")).toBeInTheDocument();
    expect(screen.queryByText(/maiúscula|minúscula|Um número/)).not.toBeInTheDocument();
    expect(requisito).toHaveAttribute("data-atendido", "false");

    await userEvent.type(screen.getByLabelText("Nova senha"), "1234567");
    expect(requisito).toHaveAttribute("data-atendido", "false");
    await userEvent.type(screen.getByLabelText("Nova senha"), "8");
    expect(requisito).toHaveAttribute("data-atendido", "true");
  });

  it("link inválido mostra o cartão com o título, o texto e o botão Pedir novo link", async () => {
    renderizar({ tipo: "link-invalido" });
    await preencher();

    await userEvent.click(screen.getByRole("button", { name: "Salvar nova senha" }));

    const cartao = await screen.findByRole("alert");
    expect(cartao).toHaveTextContent("Link inválido ou expirado");
    expect(cartao).toHaveTextContent(
      "O link de redefinição de senha não é mais válido. Solicite um novo link para continuar.",
    );
    expect(cartao.querySelector("a")).toBeNull(); // o aviso é só o texto; o link fica fora
    expect(screen.getByRole("link", { name: "Pedir novo link" })).toHaveAttribute(
      "href",
      "/recuperar-senha",
    );
  });
});
