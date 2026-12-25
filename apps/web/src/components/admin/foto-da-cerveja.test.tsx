import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { enviar, comprimir } = vi.hoisted(() => ({ enviar: vi.fn(), comprimir: vi.fn() }));
vi.mock("@/app/admin/cervejas/actions", () => ({ enviarFotoAction: enviar }));
vi.mock("@/lib/admin/comprimir-foto", () => ({ comprimirFotoParaWebp: comprimir }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));

import { FotoDaCerveja } from "./foto-da-cerveja";

const escolher = async () => {
  render(<FotoDaCerveja id="c1" imagemUrl={null} nome="Maré Alta" />);
  await userEvent.upload(
    screen.getByLabelText("Trocar foto"),
    new File(["x"], "foto.png", { type: "image/png" }),
  );
};

beforeEach(() => {
  vi.clearAllMocks();
  comprimir.mockResolvedValue(new File(["w"], "foto.webp", { type: "image/webp" }));
});

describe("FotoDaCerveja: falhas do servidor", () => {
  it("o limite de envios pede para esperar um minuto", async () => {
    enviar.mockResolvedValue({ tipo: "limite" });
    await escolher();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Muitas tentativas. Aguarde um minuto e tente de novo.",
    );
  });

  it("erro genérico segue pedindo para tentar de novo", async () => {
    enviar.mockResolvedValue({ tipo: "erro" });
    await escolher();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível enviar a foto. Tente de novo.",
    );
  });
});
