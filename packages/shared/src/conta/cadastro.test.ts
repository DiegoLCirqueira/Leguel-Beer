import { describe, expect, it } from "vitest";
import { cadastroFormSchema } from "./cadastro.js";

const valido = {
  nome: "Ana Souza",
  email: "Ana@Exemplo.com",
  dataNascimento: "15/03/1992",
  senha: "senha-forte-1",
  confirmacao: "senha-forte-1",
  aceite: true,
};

function primeiroErro(alteracao: Partial<Record<keyof typeof valido, unknown>>) {
  const result = cadastroFormSchema.safeParse({ ...valido, ...alteracao });
  return (
    result.error?.issues[0] && {
      campo: result.error.issues[0].path.join("."),
      mensagem: result.error.issues[0].message,
    }
  );
}

describe("cadastroFormSchema", () => {
  it("aceita o cadastro válido e entrega o e-mail em minúsculas e a data em AAAA-MM-DD", () => {
    expect(cadastroFormSchema.parse(valido)).toMatchObject({
      email: "ana@exemplo.com",
      dataNascimento: "1992-03-15",
    });
  });

  it("o cadastro não pede telefone", () => {
    expect(cadastroFormSchema.parse(valido)).not.toHaveProperty("telefone");
  });

  it.each([
    [{ nome: "" }, "nome", "Informe seu nome completo."],
    [{ email: "ana@" }, "email", "Informe um e-mail válido."],
    [{ dataNascimento: "" }, "dataNascimento", "Informe uma data de nascimento válida."],
    [
      { dataNascimento: "01/01/2020" },
      "dataNascimento",
      "Você precisa ter 18 anos ou mais para criar a conta.",
    ],
    [
      { senha: "abc123", confirmacao: "abc123" },
      "senha",
      "A senha precisa ter pelo menos 8 caracteres.",
    ],
    [{ confirmacao: "outra-senha-1" }, "confirmacao", "As senhas não conferem."],
    [{ aceite: false }, "aceite", "Aceite os termos para criar sua conta."],
  ])("recusa %j no campo %s", (alteracao, campo, mensagem) => {
    expect(primeiroErro(alteracao)).toEqual({ campo, mensagem });
  });
});
