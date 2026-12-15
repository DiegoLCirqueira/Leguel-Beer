import { afterEach, describe, expect, it, vi } from "vitest";
import { buscarPerfil } from "./buscar-perfil";

vi.mock("@/lib/auth/config", () => ({ urlDaApi: () => "http://api.test" }));

const perfil = {
  id: "6f1c2d3e-4a5b-4c6d-8e7f-0a1b2c3d4e5f",
  email: "diego@email.com",
  nome: "Diego Lins",
  telefone: "82998765432",
  dataNascimento: "2004-04-12",
  papel: "cliente",
  aceite: {
    termosVersao: "1",
    privacidadeVersao: "1",
    aceitoEm: "2026-12-01T10:00:00.000Z",
  },
};

const responder = (status: number, corpo?: unknown) =>
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({ status, ok: status < 400, json: async () => corpo }),
  );

afterEach(() => vi.unstubAllGlobals());

describe("buscarPerfil", () => {
  it("lê o perfil da conta com o token", async () => {
    responder(200, perfil);

    const resultado = await buscarPerfil("token-1");

    expect(resultado).toMatchObject({ tipo: "ok", perfil: { nome: "Diego Lins" } });
    expect(fetch).toHaveBeenCalledWith(
      "http://api.test/me/profile",
      expect.objectContaining({ headers: { Authorization: "Bearer token-1" } }),
    );
  });

  it.each([
    [401, "sem-sessao"],
    [404, "sem-perfil"],
    [500, "erro"],
  ])("status %i vira %s", async (status, tipo) => {
    responder(status);

    expect(await buscarPerfil("t")).toEqual({ tipo });
  });

  it("resposta fora do formato vira erro", async () => {
    responder(200, { nome: 1 });

    expect(await buscarPerfil("t")).toEqual({ tipo: "erro" });
  });

  it("falha de rede vira erro, sem lançar", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("rede")));

    expect(await buscarPerfil("t")).toEqual({ tipo: "erro" });
  });
});
