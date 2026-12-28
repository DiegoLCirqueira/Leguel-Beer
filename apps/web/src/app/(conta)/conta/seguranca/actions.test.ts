import { beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken, buscarPerfil, criarAuth, gravarSessao, trocar, redirecionar, manter } =
  vi.hoisted(() => ({
    lerToken: vi.fn(),
    buscarPerfil: vi.fn(),
    criarAuth: vi.fn(),
    gravarSessao: vi.fn(),
    trocar: vi.fn(),
    redirecionar: vi.fn((destino: string) => {
      throw new Error(`REDIRECT:${destino}`);
    }),
    manter: { valor: "1" },
  }));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken, criarAuth, gravarSessao }));
vi.mock("@/lib/conta/buscar-perfil", () => ({ buscarPerfil }));
vi.mock("@/lib/auth/trocar-senha", () => ({ trocarSenha: trocar }));
vi.mock("next/navigation", () => ({ redirect: redirecionar }));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (nome: string) => (nome === "lb_manter" ? { value: manter.valor } : undefined),
  }),
}));

import { trocarSenhaAction } from "./actions";

const sessao = { accessToken: "novo", refreshToken: "r" };
const auth = {};
const dados = { senhaAtual: "a", senha: "b", confirmacao: "c" };

beforeEach(() => {
  vi.clearAllMocks();
  manter.valor = "1";
  lerToken.mockResolvedValue("t1");
  buscarPerfil.mockResolvedValue({ tipo: "ok", perfil: { email: "dono@b.test" } });
  criarAuth.mockReturnValue(auth);
  trocar.mockResolvedValue({ tipo: "ok", sessao });
});

describe("trocarSenhaAction", () => {
  it("usa o e-mail da sessão, nunca o do formulário, e não devolve a sessão ao navegador", async () => {
    await expect(trocarSenhaAction({ ...dados, email: "outro@b.test" })).resolves.toEqual({
      tipo: "ok",
    });

    expect(buscarPerfil).toHaveBeenCalledWith("t1");
    expect(trocar).toHaveBeenCalledWith({ ...dados, email: "dono@b.test" }, { auth });
  });

  it.each([
    ["1", true],
    ["0", false],
  ])(
    "grava a sessão nova com a mesma escolha de Manter-me conectado (%s)",
    async (valor, igual) => {
      manter.valor = valor;

      await trocarSenhaAction(dados);

      expect(gravarSessao).toHaveBeenCalledWith(sessao, igual);
    },
  );

  it("entrada malformada vira texto vazio, para a validação recusar", async () => {
    await trocarSenhaAction({ senhaAtual: 1, senha: ["x"] });

    expect(trocar).toHaveBeenCalledWith(
      { senhaAtual: "", senha: "", confirmacao: "", email: "dono@b.test" },
      { auth },
    );
  });

  it.each([
    [{ tipo: "limite" }],
    [{ tipo: "erro" }],
    [{ tipo: "invalido", erros: { senhaAtual: "Senha atual incorreta." } }],
  ])("devolve %o sem gravar sessão", async (resultado) => {
    trocar.mockResolvedValue(resultado);

    await expect(trocarSenhaAction(dados)).resolves.toEqual(resultado);
    expect(gravarSessao).not.toHaveBeenCalled();
  });

  it.each([
    ["sem token", () => lerToken.mockResolvedValue(undefined)],
    ["sessão recusada", () => buscarPerfil.mockResolvedValue({ tipo: "sem-sessao" })],
  ])("%s leva a entrar e volta à Segurança", async (_nome, preparar) => {
    preparar();

    await expect(trocarSenhaAction(dados)).rejects.toThrow(
      "REDIRECT:/entrar?retorno=%2Fconta%2Fseguranca",
    );
    expect(trocar).not.toHaveBeenCalled();
  });

  it.each([
    ["perfil indisponível", () => buscarPerfil.mockResolvedValue({ tipo: "erro" })],
    ["login sem configuração", () => criarAuth.mockReturnValue(undefined)],
  ])("%s é erro, sem trocar", async (_nome, preparar) => {
    preparar();

    await expect(trocarSenhaAction(dados)).resolves.toEqual({ tipo: "erro" });
    expect(trocar).not.toHaveBeenCalled();
  });
});
