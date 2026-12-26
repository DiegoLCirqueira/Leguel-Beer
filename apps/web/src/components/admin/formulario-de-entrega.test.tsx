import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { salvar, atualizar } = vi.hoisted(() => ({ salvar: vi.fn(), atualizar: vi.fn() }));
vi.mock("@/app/admin/entrega/actions", () => ({ salvarEntregaAction: salvar }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: atualizar }) }));

import { FormularioDeEntrega } from "./formulario-de-entrega";

const inicial = {
  origem: { cep: "57035000", rua: "Rua A", numero: "10", bairro: "Centro", cidade: "Maceió" },
  taxaBaseCentavos: 500,
  valorPorKmCentavos: 150,
  raioMaximoKm: 20,
  freteGratisMinimoCentavos: 15000,
};

const trocar = async (rotulo: string, valor: string) => {
  const campo = screen.getByLabelText(rotulo);
  await userEvent.clear(campo);
  if (valor) await userEvent.type(campo, valor);
};
const salvarForm = () => userEvent.click(screen.getByRole("button", { name: "Salvar" }));

beforeEach(() => {
  vi.clearAllMocks();
  salvar.mockResolvedValue({ tipo: "ok" });
});

describe("FormularioDeEntrega", () => {
  it("mostra as configurações salvas em reais e com o CEP mascarado", () => {
    render(<FormularioDeEntrega inicial={inicial} />);
    expect(screen.getByLabelText("Taxa base (R$)")).toHaveValue("5,00");
    expect(screen.getByLabelText("Valor por km (R$)")).toHaveValue("1,50");
    expect(screen.getByLabelText("Raio máximo (km)")).toHaveValue("20");
    expect(screen.getByLabelText("Mínimo para frete grátis (R$)")).toHaveValue("150,00");
    expect(screen.getByLabelText("CEP")).toHaveValue("57035-000");
  });

  it("com a origem ainda não editada, os campos do endereço vêm vazios", () => {
    render(<FormularioDeEntrega inicial={{ ...inicial, origem: null }} />);
    expect(screen.getByLabelText("CEP")).toHaveValue("");
    expect(screen.getByLabelText("Rua")).toHaveValue("");
  });

  it("envia os valores em centavos e atualiza a tela", async () => {
    render(<FormularioDeEntrega inicial={inicial} />);
    await trocar("Valor por km (R$)", "2,00");
    await salvarForm();
    await waitFor(() =>
      expect(salvar).toHaveBeenCalledWith(
        expect.objectContaining({
          valorPorKmCentavos: 200,
          taxaBaseCentavos: 500,
          raioMaximoKm: 20,
        }),
      ),
    );
    expect(await screen.findByText("Configurações salvas.")).toBeInTheDocument();
    expect(atualizar).toHaveBeenCalled();
  });

  it.each([
    ["Taxa base (R$)", "100,01", "Informe um valor de R$ 0,00 a R$ 100,00."],
    ["Valor por km (R$)", "-1", "Informe um valor de R$ 0,00 a R$ 100,00."],
    ["Raio máximo (km)", "0", "Informe um raio de 1 a 100 km."],
    ["Raio máximo (km)", "101", "Informe um raio de 1 a 100 km."],
    ["Mínimo para frete grátis (R$)", "10000,01", "Informe um valor de R$ 0,00 a R$ 10.000,00."],
    ["CEP", "123", "Informe o CEP com 8 dígitos."],
    ["Rua", "", "Informe a rua."],
  ])("%s = %j mostra o erro no campo e não salva", async (rotulo, valor, mensagem) => {
    render(<FormularioDeEntrega inicial={inicial} />);
    await trocar(rotulo, valor);
    await salvarForm();
    expect(await screen.findByText(mensagem)).toBeInTheDocument();
    expect(screen.getByLabelText(rotulo)).toHaveAttribute("aria-invalid", "true");
    expect(salvar).not.toHaveBeenCalled();
  });

  it("mapas fora do ar mostra a mensagem da spec", async () => {
    salvar.mockResolvedValue({ tipo: "mapas-fora" });
    render(<FormularioDeEntrega inicial={inicial} />);
    await salvarForm();
    expect(
      await screen.findByText(
        "Não conseguimos calcular o frete agora. Tente de novo em instantes.",
      ),
    ).toBeInTheDocument();
    expect(atualizar).not.toHaveBeenCalled();
  });

  it("erro genérico segue pedindo para tentar de novo, sem a mensagem de limite", async () => {
    salvar.mockResolvedValue({ tipo: "erro" });
    render(<FormularioDeEntrega inicial={inicial} />);
    await salvarForm();
    expect(await screen.findByText("Não foi possível salvar. Tente de novo.")).toBeInTheDocument();
    expect(
      screen.queryByText("Muitas tentativas. Aguarde um minuto e tente de novo."),
    ).not.toBeInTheDocument();
  });

  it("o limite de escritas pede para esperar um minuto, sem apagar o que foi digitado", async () => {
    salvar.mockResolvedValue({ tipo: "limite" });
    render(<FormularioDeEntrega inicial={inicial} />);
    await salvarForm();
    expect(
      await screen.findByText("Muitas tentativas. Aguarde um minuto e tente de novo."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Rua")).toHaveValue("Rua A");
    expect(atualizar).not.toHaveBeenCalled();
  });

  it("endereço não localizado avisa e não atualiza", async () => {
    salvar.mockResolvedValue({ tipo: "endereco-nao-localizado" });
    render(<FormularioDeEntrega inicial={inicial} />);
    await salvarForm();
    expect(await screen.findByText(/Não encontramos esse endereço/)).toBeInTheDocument();
  });

  it("enquanto salva, o botão mostra o carregamento e fica ocupado", async () => {
    let liberar: (v: unknown) => void = () => undefined;
    salvar.mockReturnValue(new Promise((r) => (liberar = r)));
    render(<FormularioDeEntrega inicial={inicial} />);
    fireEvent.submit(screen.getByRole("form", { name: "Configurações de entrega" }));

    const botao = await screen.findByRole("button", { name: /Salvar/ });
    expect(botao).toHaveAttribute("aria-busy", "true");
    expect(botao).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent("Carregando");
    liberar({ tipo: "ok" });
    await waitFor(() => expect(screen.getByRole("button", { name: "Salvar" })).toBeEnabled());
  });

  it("dois toques seguidos salvam uma vez só", async () => {
    let liberar: (v: unknown) => void = () => undefined;
    salvar.mockReturnValue(new Promise((r) => (liberar = r)));
    render(<FormularioDeEntrega inicial={inicial} />);
    const form = screen.getByRole("form", { name: "Configurações de entrega" });
    fireEvent.submit(form);
    fireEvent.submit(form);
    expect(salvar).toHaveBeenCalledTimes(1);
    liberar({ tipo: "ok" });
  });
});

describe("FormularioDeEntrega: foco no primeiro campo inválido", () => {
  it("campos inválidos: o foco vai ao primeiro deles, na ordem da tela", async () => {
    render(<FormularioDeEntrega inicial={inicial} />);
    await trocar("Rua", "");
    await trocar("Raio máximo (km)", "0");

    await salvarForm();

    expect(screen.getByLabelText("Rua")).toHaveFocus();
  });

  it("só um campo de frete inválido: o foco vai a ele", async () => {
    render(<FormularioDeEntrega inicial={inicial} />);
    await trocar("Raio máximo (km)", "0");

    await salvarForm();

    expect(screen.getByLabelText("Raio máximo (km)")).toHaveFocus();
  });
});
