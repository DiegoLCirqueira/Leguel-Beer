import { beforeEach, describe, expect, it, vi } from "vitest";

const { lerToken, enviar } = vi.hoisted(() => ({ lerToken: vi.fn(), enviar: vi.fn() }));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken }));
vi.mock("@/lib/admin/cervejas", () => ({
  enviarFotoDaCerveja: enviar,
  criarCerveja: vi.fn(),
  editarCerveja: vi.fn(),
}));

import { enviarFotoAction } from "./actions";

const ID = "0f8fad5b-d9cb-469f-a165-70867728950e";

describe("enviarFotoAction", () => {
  beforeEach(() => {
    lerToken.mockResolvedValue("tok");
    enviar.mockReset();
  });

  it("recusa arquivo acima de 40 KB sem ler o conteúdo nem chamar o envio", async () => {
    const grande = new File([new Uint8Array(40 * 1024 + 1)], "f.webp", { type: "image/webp" });
    const ler = vi.spyOn(grande, "arrayBuffer");
    const formulario = new FormData();
    formulario.set("foto", grande);

    const r = await enviarFotoAction(ID, formulario);

    expect(r).toEqual({ tipo: "recusado", mensagem: "A foto precisa ser um WebP de até 40 KB." });
    expect(ler).not.toHaveBeenCalled();
    expect(enviar).not.toHaveBeenCalled();
  });

  it("arquivo dentro do limite segue para o envio com os bytes", async () => {
    enviar.mockResolvedValue({ tipo: "ok" });
    const formulario = new FormData();
    formulario.set("foto", new File([new Uint8Array([1, 2, 3])], "f.webp", { type: "image/webp" }));

    expect(await enviarFotoAction(ID, formulario)).toEqual({ tipo: "ok" });
    expect(enviar.mock.calls[0]![2]).toEqual(new Uint8Array([1, 2, 3]));
  });

  it("sem sessão e sem arquivo", async () => {
    lerToken.mockResolvedValue(undefined);
    expect(await enviarFotoAction(ID, new FormData())).toEqual({ tipo: "sem-sessao" });
    lerToken.mockResolvedValue("tok");
    expect(await enviarFotoAction(ID, new FormData())).toEqual({ tipo: "erro" });
  });
});
