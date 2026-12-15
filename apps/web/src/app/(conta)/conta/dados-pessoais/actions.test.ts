import { beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken, editar } = vi.hoisted(() => ({ lerToken: vi.fn(), editar: vi.fn() }));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken }));
vi.mock("@/lib/conta/editar-perfil", () => ({ editarPerfil: editar }));
const revalidar = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ revalidatePath: revalidar }));

import { salvarDadosPessoaisAction } from "./actions";

const dados = { nome: "Ana Souza", telefone: "(82) 99876-5432", dataNascimento: "15/03/1992" };

beforeEach(() => {
  vi.clearAllMocks();
  lerToken.mockResolvedValue("tok");
  editar.mockResolvedValue({ tipo: "ok" });
});

describe("salvarDadosPessoaisAction", () => {
  it("sem sessão não chama a API", async () => {
    lerToken.mockResolvedValue(undefined);

    expect(await salvarDadosPessoaisAction(dados)).toEqual({ tipo: "sem-sessao" });
    expect(editar).not.toHaveBeenCalled();
  });

  it("valida de novo no servidor e devolve a mensagem de cada campo", async () => {
    const r = await salvarDadosPessoaisAction({
      nome: "",
      telefone: "(82) 1234",
      dataNascimento: "31/02/1990",
    });

    expect(r).toEqual({
      tipo: "invalido",
      erros: {
        nome: "Informe seu nome completo.",
        telefone: "Informe um telefone com DDD.",
        dataNascimento: "Informe uma data de nascimento válida.",
      },
    });
    expect(editar).not.toHaveBeenCalled();
  });

  it("telefone e nascimento vazios são aceitos e vão como nulos", async () => {
    await salvarDadosPessoaisAction({ nome: "Ana Souza", telefone: "", dataNascimento: "" });

    expect(editar).toHaveBeenCalledWith("tok", {
      nome: "Ana Souza",
      telefone: null,
      dataNascimento: null,
    });
  });

  it("envia só nome, telefone (dígitos) e nascimento (ISO), nunca e-mail nem id", async () => {
    await salvarDadosPessoaisAction({ ...dados, email: "outro@x.com", id: "x", papel: "admin" });

    expect(editar).toHaveBeenCalledWith("tok", {
      nome: "Ana Souza",
      telefone: "82998765432",
      dataNascimento: "1992-03-15",
    });
  });

  it("depois de salvar atualiza as páginas que mostram o perfil", async () => {
    await salvarDadosPessoaisAction(dados);

    expect(revalidar).toHaveBeenCalledWith("/conta");
    expect(revalidar).toHaveBeenCalledWith("/conta/dados-pessoais");
  });

  it("repassa a falha da API", async () => {
    editar.mockResolvedValue({ tipo: "erro" });

    expect(await salvarDadosPessoaisAction(dados)).toEqual({ tipo: "erro" });
    expect(revalidar).not.toHaveBeenCalled();
  });
});
