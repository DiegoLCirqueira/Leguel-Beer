import { afterEach, describe, expect, it, vi } from "vitest";
import { editarPerfil } from "./editar-perfil";

vi.mock("@/lib/auth/config", () => ({ urlDaApi: () => "http://api.test" }));

const perfil = {
  id: "0f8fad5b-d9cb-469f-a165-70867728950e",
  email: "ana@exemplo.com",
  nome: "Ana Souza",
  telefone: "82998765432",
  dataNascimento: "1992-03-15",
  papel: "cliente",
  aceite: { termosVersao: "1", privacidadeVersao: "1", aceitoEm: "2026-11-01T10:00:00.000Z" },
};
const dados = { nome: "Ana Souza", telefone: "82998765432", dataNascimento: "1992-03-15" };
const responder = (status: number, corpo?: unknown) =>
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({ status, ok: status < 400, json: async () => corpo }),
  );
afterEach(() => vi.unstubAllGlobals());

describe("editarPerfil", () => {
  it("envia PUT /me/profile só com nome, telefone e nascimento, e devolve o perfil", async () => {
    responder(200, perfil);

    expect(await editarPerfil("tok", dados)).toEqual({ tipo: "ok", perfil });
    expect(fetch).toHaveBeenCalledWith(
      "http://api.test/me/profile",
      expect.objectContaining({
        method: "PUT",
        body: JSON.stringify(dados),
        headers: { Authorization: "Bearer tok", "Content-Type": "application/json" },
      }),
    );
  });

  it.each([
    [401, { tipo: "sem-sessao" }],
    [404, { tipo: "sem-perfil" }],
    [400, { tipo: "invalido" }],
    [500, { tipo: "erro" }],
  ])("status %i vira %j", async (status, esperado) => {
    responder(status, {});

    expect(await editarPerfil("tok", dados)).toEqual(esperado);
  });

  it("rede fora do ar ou corpo fora do contrato vira erro", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("rede")));
    expect(await editarPerfil("tok", dados)).toEqual({ tipo: "erro" });

    responder(200, { nome: 1 });
    expect(await editarPerfil("tok", dados)).toEqual({ tipo: "erro" });
  });
});
