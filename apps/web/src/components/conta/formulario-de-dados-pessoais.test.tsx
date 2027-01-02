import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { salvar, empurrar } = vi.hoisted(() => ({ salvar: vi.fn(), empurrar: vi.fn() }));
vi.mock("@/app/(conta)/conta/dados-pessoais/actions", () => ({
  salvarDadosPessoaisAction: salvar,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: empurrar, refresh: vi.fn() }) }));

import { FormularioDeDadosPessoais } from "./formulario-de-dados-pessoais";

const perfil = {
  nome: "Ana Souza",
  email: "ana@exemplo.com",
  telefone: "82998765432" as string | null,
  dataNascimento: "1992-03-15" as string | null,
};
const abrir = (extra = {}, retorno = "/conta") =>
  render(<FormularioDeDadosPessoais perfil={{ ...perfil, ...extra }} retorno={retorno} />);
const enviar = () => userEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

beforeEach(() => {
  vi.clearAllMocks();
  salvar.mockResolvedValue({ tipo: "ok" });
});

describe("FormularioDeDadosPessoais", () => {
  it("sem JavaScript o envio nativo usa POST para manter os dados pessoais fora da URL", () => {
    const html = renderToStaticMarkup(
      <FormularioDeDadosPessoais perfil={perfil} retorno="/conta" />,
    );
    const documento = new DOMParser().parseFromString(html, "text/html");
    const botao = documento.querySelector<HTMLButtonElement>('button[type="submit"]');

    expect(botao?.form?.method).toBe("post");
    expect(botao?.hasAttribute("formmethod")).toBe(false);
  });

  it("mostra os dados atuais com máscara, e o e-mail só leitura", () => {
    abrir();

    expect(screen.getByLabelText("Nome completo")).toHaveValue("Ana Souza");
    expect(screen.getByLabelText("Telefone (opcional)")).toHaveValue("(82) 99876-5432");
    expect(screen.getByLabelText("Data de nascimento")).toHaveValue("15/03/1992");
    const email = screen.getByLabelText("E-mail");
    expect(email).toHaveValue("ana@exemplo.com");
    expect(email).toHaveAttribute("readonly");
  });

  it("não tem foto nem gênero", () => {
    abrir();

    expect(screen.queryByText(/gênero|foto/i)).not.toBeInTheDocument();
  });

  it("tem as ajudas do telefone e da maioridade", () => {
    abrir();

    expect(screen.getByText("Informe um número com DDD.")).toBeInTheDocument();
    expect(screen.getByText("Você precisa ter 18 anos ou mais para comprar.")).toBeInTheDocument();
  });

  it("sem telefone nem nascimento, os campos vêm vazios", () => {
    abrir({ telefone: null, dataNascimento: null });

    expect(screen.getByLabelText("Telefone (opcional)")).toHaveValue("");
    expect(screen.getByLabelText("Data de nascimento")).toHaveValue("");
  });

  it("aplica as máscaras ao digitar", async () => {
    abrir({ telefone: null, dataNascimento: null });

    await userEvent.type(screen.getByLabelText("Telefone (opcional)"), "82998765432");
    await userEvent.type(screen.getByLabelText("Data de nascimento"), "15031992");

    expect(screen.getByLabelText("Telefone (opcional)")).toHaveValue("(82) 99876-5432");
    expect(screen.getByLabelText("Data de nascimento")).toHaveValue("15/03/1992");
  });

  it("salva, mostra o toast Perfil atualizado e fica na tela", async () => {
    abrir();

    await enviar();

    await waitFor(() =>
      expect(salvar).toHaveBeenCalledWith({
        nome: "Ana Souza",
        telefone: "(82) 99876-5432",
        dataNascimento: "15/03/1992",
      }),
    );
    expect(await screen.findByText("Perfil atualizado")).toBeInTheDocument();
    expect(empurrar).not.toHaveBeenCalled();
  });

  it("vindo do checkout, depois de salvar volta para o retorno", async () => {
    abrir({}, "/checkout");

    await enviar();

    await waitFor(() => expect(empurrar).toHaveBeenCalledWith("/checkout"));
  });

  it.each([
    ["Nome completo", "", "Informe seu nome completo."],
    ["Telefone (opcional)", "(82) 1234", "Informe um telefone com DDD."],
    ["Data de nascimento", "31/02/1990", "Informe uma data de nascimento válida."],
  ])("%s inválido mostra o erro junto ao campo e não salva", async (rotulo, valor, mensagem) => {
    abrir();
    const campo = screen.getByLabelText(rotulo);
    await userEvent.clear(campo);
    if (valor) await userEvent.type(campo, valor);

    await enviar();

    expect(await screen.findByText(mensagem)).toBeInTheDocument();
    expect(campo).toHaveAttribute("aria-invalid", "true");
    expect(salvar).not.toHaveBeenCalled();
  });

  it("telefone vazio é aceito e vai em branco", async () => {
    abrir();
    await userEvent.clear(screen.getByLabelText("Telefone (opcional)"));

    await enviar();

    await waitFor(() => expect(salvar).toHaveBeenCalled());
    expect(salvar.mock.calls[0]?.[0].telefone).toBe("");
  });

  it("enquanto salva, o botão fica ocupado e desabilitado", async () => {
    let liberar: (v: unknown) => void = () => undefined;
    salvar.mockReturnValue(new Promise((r) => (liberar = r)));
    abrir();

    await enviar();

    const botao = await screen.findByRole("button", { name: /Salvar alterações/ });
    expect(botao).toHaveAttribute("aria-busy", "true");
    expect(botao).toBeDisabled();
    liberar({ tipo: "ok" });
  });

  it("falha da API mostra o aviso e mantém o que foi digitado", async () => {
    salvar.mockResolvedValue({ tipo: "erro" });
    abrir();

    await enviar();

    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível salvar");
    expect(screen.getByLabelText("Nome completo")).toHaveValue("Ana Souza");
    expect(screen.queryByText("Perfil atualizado")).not.toBeInTheDocument();
  });

  it("erro por campo vindo do servidor aparece junto ao campo", async () => {
    salvar.mockResolvedValue({
      tipo: "invalido",
      erros: { telefone: "Informe um telefone com DDD." },
    });
    abrir();

    await enviar();

    expect(await screen.findByText("Informe um telefone com DDD.")).toBeInTheDocument();
  });

  it("Cancelar volta para o retorno sem salvar", async () => {
    abrir();

    await userEvent.click(screen.getByRole("link", { name: "Cancelar" }));

    expect(salvar).not.toHaveBeenCalled();
  });
});
