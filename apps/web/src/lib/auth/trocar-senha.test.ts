import { beforeEach, describe, expect, it, vi } from "vitest";
import { trocarSenha } from "./trocar-senha";

const sessao = {
  accessToken: "novo",
  refreshToken: "r",
  user: { id: "u1", email: "a@b.test", metadata: {} },
};
const entrada = {
  email: "a@b.test",
  senhaAtual: "senha-antiga",
  senha: "senha-nova-1",
  confirmacao: "senha-nova-1",
};
const ordem: string[] = [];
const passo = <T>(nome: string, valor: T) =>
  vi.fn(async () => {
    ordem.push(nome);
    return valor;
  });
const criarAuth = () => ({
  signInPassword: passo("entrar", { tipo: "ok" as const, sessao }),
  updatePassword: passo("trocar", true),
  signOutOthers: passo("outras", true),
  signOut: passo("sair", true),
});
let auth: ReturnType<typeof criarAuth>;

beforeEach(() => {
  ordem.length = 0;
  auth = criarAuth();
});

describe("trocarSenha", () => {
  it("confere a atual, troca e encerra as outras sessões, nesta ordem, com o token novo", async () => {
    await expect(trocarSenha(entrada, { auth })).resolves.toEqual({ tipo: "ok", sessao });

    expect(ordem).toEqual(["entrar", "trocar", "outras"]);
    expect(auth.signInPassword).toHaveBeenCalledWith("a@b.test", "senha-antiga");
    expect(auth.updatePassword).toHaveBeenCalledWith("novo", "senha-nova-1");
    expect(auth.signOutOthers).toHaveBeenCalledWith("novo");
  });

  it.each([
    [{ senhaAtual: "" }, { senhaAtual: "Informe a senha atual." }],
    [
      { senha: "1234567", confirmacao: "1234567" },
      { senha: "A senha precisa ter pelo menos 8 caracteres." },
    ],
    [{ confirmacao: "outra-coisa" }, { confirmacao: "As senhas não conferem." }],
    [
      { senha: "senha-antiga", confirmacao: "senha-antiga" },
      { senha: "A nova senha precisa ser diferente da atual." },
    ],
  ])("%o é recusado sem falar com o serviço de login", async (extra, erros) => {
    await expect(trocarSenha({ ...entrada, ...extra }, { auth })).resolves.toEqual({
      tipo: "invalido",
      erros,
    });

    expect(ordem).toEqual([]);
  });

  it("senha atual errada não troca nada", async () => {
    auth.signInPassword.mockResolvedValue({ tipo: "credenciais" } as never);

    await expect(trocarSenha(entrada, { auth })).resolves.toEqual({
      tipo: "invalido",
      erros: { senhaAtual: "Senha atual incorreta." },
    });
    expect(auth.updatePassword).not.toHaveBeenCalled();
  });

  it.each([
    ["limite", "limite"],
    ["erro", "erro"],
    ["nao-confirmado", "erro"],
  ])("entrada '%s' vira '%s' sem trocar", async (tipo, esperado) => {
    auth.signInPassword.mockResolvedValue({ tipo } as never);

    await expect(trocarSenha(entrada, { auth })).resolves.toEqual({ tipo: esperado });
    expect(auth.updatePassword).not.toHaveBeenCalled();
  });

  it("se a troca falha, encerra só a sessão recém-criada e não mexe nas outras", async () => {
    auth.updatePassword.mockResolvedValue(false);

    await expect(trocarSenha(entrada, { auth })).resolves.toEqual({ tipo: "erro" });

    expect(auth.signOut).toHaveBeenCalledWith("novo");
    expect(auth.signOutOthers).not.toHaveBeenCalled();
  });

  it("falha ao encerrar as outras sessões tenta de novo e não desfaz o sucesso", async () => {
    auth.signOutOthers.mockResolvedValue(false);
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(trocarSenha(entrada, { auth })).resolves.toEqual({ tipo: "ok", sessao });

    expect(auth.signOutOthers).toHaveBeenCalledTimes(2);
    expect(log).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/senha-|a@b\.test|novo/);
    log.mockRestore();
  });
});
