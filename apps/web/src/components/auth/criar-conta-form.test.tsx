import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { ResultadoCriarConta } from "@/lib/auth/criar-conta";
import { CriarContaForm } from "./criar-conta-form";

// Digitar com userEvent é lento: sob carga (suíte inteira em paralelo) estes testes passavam de 5 s
// sem haver falha real. O teto maior vale só neste arquivo.
vi.setConfig({ testTimeout: 20_000 });

const renderizar = (
  resultado: ResultadoCriarConta = { tipo: "enviado", email: "ana@exemplo.com" },
) => {
  const criar = vi.fn().mockResolvedValue(resultado);
  render(<CriarContaForm criar={criar} />);
  return criar;
};

async function preencherValido() {
  await userEvent.type(screen.getByLabelText("Nome completo"), "Ana Souza");
  await userEvent.type(screen.getByLabelText("E-mail"), "ana@exemplo.com");
  await userEvent.type(screen.getByLabelText("Data de nascimento"), "15031992");
  await userEvent.type(screen.getByLabelText("Senha", { exact: true }), "senha-segura");
  await userEvent.type(screen.getByLabelText("Confirmar senha"), "senha-segura");
  await userEvent.click(
    screen.getByRole("checkbox", { name: /Li e concordo com os Termos de Uso/ }),
  );
}

describe("CriarContaForm", () => {
  it("sem JavaScript o envio nativo usa POST para manter a senha fora da URL", () => {
    const html = renderToStaticMarkup(<CriarContaForm criar={vi.fn()} />);
    const documento = new DOMParser().parseFromString(html, "text/html");
    const botao = documento.querySelector<HTMLButtonElement>('button[type="submit"]');

    expect(botao?.form?.method).toBe("post");
    expect(botao?.hasAttribute("formmethod")).toBe(false);
  });

  it("mostra os campos do Figma com os placeholders e o aceite com os links em nova aba", () => {
    renderizar();

    expect(screen.getByPlaceholderText("Ex.: João da Silva")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Ex.: seuemail@email.com")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("dd/mm/aaaa")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("No mínimo 8 caracteres")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Repita sua senha")).toBeInTheDocument();
    expect(
      screen.getByRole("checkbox", { name: /Li e concordo com os Termos de Uso/ }),
    ).not.toBeChecked();
    const termos = screen.getByRole("link", { name: "Termos de Uso" });
    expect(termos).toHaveAttribute("href", "/termos");
    expect(termos).toHaveAttribute("target", "_blank");
    expect(termos).toHaveAttribute("rel", expect.stringContaining("noopener"));
    // Sem "noreferrer": o referrer diz à página dos termos que a pessoa veio do cadastro.
    expect(termos.getAttribute("rel")).not.toContain("noreferrer");
    const privacidade = screen.getByRole("link", { name: "Política de Privacidade" });
    expect(privacidade).toHaveAttribute("href", "/privacidade");
    expect(privacidade).toHaveAttribute("target", "_blank");
    expect(screen.getByRole("button", { name: "Criar conta" })).toBeInTheDocument();
  });

  it("segue a ordem do desenho: nome, e-mail, senha, confirmar senha e data de nascimento", () => {
    renderizar();

    const campos = screen.getAllByRole("textbox", { hidden: false });
    const senhas = [
      screen.getByLabelText("Senha", { exact: true }),
      screen.getByLabelText("Confirmar senha"),
    ];
    const ordem = [
      screen.getByLabelText("Nome completo"),
      screen.getByLabelText("E-mail"),
      ...senhas,
      screen.getByLabelText("Data de nascimento"),
    ];
    expect(campos.length).toBeGreaterThan(0);
    ordem.slice(1).forEach((campo, i) => {
      expect(
        ordem[i]!.compareDocumentPosition(campo) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });
  });

  it("mostra o aviso 18+ com a Lei 13.106/2015 abaixo da data de nascimento", () => {
    renderizar();

    const aviso = screen.getByText("É necessário ser maior de 18 anos.");
    expect(
      screen.getByText(
        "A venda de bebidas alcoólicas é proibida para menores de 18 anos (Lei nº 13.106/2015).",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText("Data de nascimento").compareDocumentPosition(aviso) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("o aceite diz que a pessoa leu e concorda, com o asterisco de obrigatório", () => {
    renderizar();

    expect(
      screen.getByRole("checkbox", {
        name: "Li e concordo com os Termos de Uso e Política de Privacidade da Leguelé Beer.",
      }),
    ).toBeInTheDocument();
  });

  it("aplica a máscara dd/mm/aaaa na data de nascimento enquanto digita", async () => {
    renderizar();

    await userEvent.type(screen.getByLabelText("Data de nascimento"), "15031992");

    expect(screen.getByLabelText("Data de nascimento")).toHaveValue("15/03/1992");
  });

  it("o olho mostra e esconde cada senha", async () => {
    renderizar();
    const senha = screen.getByLabelText("Senha", { exact: true });
    expect(senha).toHaveAttribute("type", "password");

    await userEvent.click(screen.getAllByRole("button", { name: "Mostrar senha" })[0]!);

    expect(senha).toHaveAttribute("type", "text");
    expect(screen.getByLabelText("Confirmar senha")).toHaveAttribute("type", "password");
    expect(screen.getByRole("button", { name: "Esconder senha" })).toBeInTheDocument();
  });

  it("mostra a mensagem junto de cada campo inválido e não chama o servidor", async () => {
    const criar = renderizar();

    await userEvent.type(screen.getByLabelText("E-mail"), "ana@");
    await userEvent.type(screen.getByLabelText("Data de nascimento"), "01012020");
    await userEvent.type(screen.getByLabelText("Senha", { exact: true }), "abc123");
    await userEvent.click(screen.getByRole("button", { name: "Criar conta" }));

    const nome = screen.getByLabelText("Nome completo");
    expect(nome).toHaveAttribute("aria-invalid", "true");
    expect(nome).toHaveAccessibleDescription("Informe seu nome completo.");
    expect(screen.getByLabelText("E-mail")).toHaveAccessibleDescription(
      "Informe um e-mail válido.",
    );
    expect(screen.getByLabelText("Data de nascimento")).toHaveAccessibleDescription(
      "Você precisa ter 18 anos ou mais para criar a conta.",
    );
    expect(screen.getByLabelText("Senha", { exact: true })).toHaveAccessibleDescription(
      "A senha precisa ter pelo menos 8 caracteres.",
    );
    expect(screen.getByText("Aceite os termos para criar sua conta.")).toBeInTheDocument();
    expect(criar).not.toHaveBeenCalled();
  });

  it("aponta a confirmação diferente da senha", async () => {
    renderizar();
    await preencherValido();
    await userEvent.clear(screen.getByLabelText("Confirmar senha"));
    await userEvent.type(screen.getByLabelText("Confirmar senha"), "outra-senha");

    await userEvent.click(screen.getByRole("button", { name: "Criar conta" }));

    expect(screen.getByLabelText("Confirmar senha")).toHaveAccessibleDescription(
      "As senhas não conferem.",
    );
  });

  it("envia os dados e avisa que o link de confirmação foi enviado", async () => {
    const criar = renderizar();
    await preencherValido();

    await userEvent.click(screen.getByRole("button", { name: "Criar conta" }));

    await waitFor(() => expect(criar).toHaveBeenCalledTimes(1));
    expect(criar).toHaveBeenCalledWith({
      nome: "Ana Souza",
      email: "ana@exemplo.com",
      dataNascimento: "15/03/1992",
      senha: "senha-segura",
      confirmacao: "senha-segura",
      aceite: true,
    });
    expect(
      await screen.findByText(
        "Enviamos um link de confirmação para ana@exemplo.com. Abra o e-mail para ativar sua conta.",
      ),
    ).toBeInTheDocument();
  });

  it("e-mail que já tem conta leva à tela de entrar com o e-mail preenchido", async () => {
    renderizar({ tipo: "email-ja-cadastrado", email: "ana@exemplo.com" });
    await preencherValido();

    await userEvent.click(screen.getByRole("button", { name: "Criar conta" }));

    expect(await screen.findByText(/Este e-mail já tem conta\./)).toBeInTheDocument();
    const entrar = screen
      .getAllByRole("link", { name: "Entrar" })
      .find((link) => link.getAttribute("href")?.includes("email="));
    expect(entrar).toHaveAttribute("href", "/entrar?email=ana%40exemplo.com");
  });

  it("o limite de requisições mostra 'Muitas tentativas', sem apagar o que foi digitado", async () => {
    renderizar({ tipo: "limite" });
    await preencherValido();

    await userEvent.click(screen.getByRole("button", { name: "Criar conta" }));

    expect(
      await screen.findByText("Muitas tentativas. Aguarde um minuto e tente de novo."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Nome completo")).toHaveValue("Ana Souza");
  });

  it("mostra o erro inesperado sem apagar o que foi digitado", async () => {
    renderizar({ tipo: "erro" });
    await preencherValido();

    await userEvent.click(screen.getByRole("button", { name: "Criar conta" }));

    expect(
      await screen.findByText("Não foi possível concluir agora. Tente de novo em instantes."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Nome completo")).toHaveValue("Ana Souza");
  });

  it("mostra o convite para entrar no rodapé do formulário", () => {
    renderizar();

    expect(screen.getByText("Já tem uma conta?")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Entrar" })).toHaveAttribute("href", "/entrar");
  });

  it("põe o convite para entrar numa faixa de fundo escuro, legível sobre a folhagem", () => {
    renderizar();

    const faixa = screen.getByText("Já tem uma conta?").parentElement;
    expect(faixa).toHaveClass("bg-fundo/85");
    expect(faixa).toContainElement(screen.getByRole("link", { name: "Entrar" }));
  });

  it("leva o foco ao primeiro campo com erro ao enviar", async () => {
    renderizar();
    await userEvent.type(screen.getByLabelText("Nome completo"), "Ana Souza");

    await userEvent.click(screen.getByRole("button", { name: "Criar conta" }));

    expect(screen.getByLabelText("E-mail")).toHaveFocus();
  });

  it("dá um nome a cada campo, para o navegador e os gerenciadores de senha", () => {
    renderizar();

    expect(screen.getByLabelText("Nome completo")).toHaveAttribute("name", "nome");
    expect(screen.getByLabelText("E-mail")).toHaveAttribute("name", "email");
    expect(screen.getByLabelText("Data de nascimento")).toHaveAttribute("name", "dataNascimento");
    expect(screen.getByLabelText("Senha", { exact: true })).toHaveAttribute("name", "senha");
    expect(screen.getByLabelText("Confirmar senha")).toHaveAttribute("name", "confirmacao");
  });
});
