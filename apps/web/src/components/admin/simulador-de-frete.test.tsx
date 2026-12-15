import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { simular } = vi.hoisted(() => ({ simular: vi.fn() }));
vi.mock("@/app/admin/entrega/actions", () => ({ simularEntregaAction: simular }));

import { SimuladorDeFrete } from "./simulador-de-frete";

const rodar = () => userEvent.click(screen.getByRole("button", { name: "Simular" }));

beforeEach(() => vi.clearAllMocks());

describe("SimuladorDeFrete", () => {
  it("a origem como destino mostra distância e frete", async () => {
    simular.mockResolvedValue({
      tipo: "ok",
      simulacao: { naArea: true, distanciaMetros: 5200, freteCentavos: 1550, gratis: false },
    });
    render(<SimuladorDeFrete />);
    await userEvent.type(screen.getByLabelText("Subtotal (R$)"), "90,50");
    await rodar();
    expect(simular).toHaveBeenCalledWith({
      destino: { tipo: "origem" },
      subtotalCentavos: 9050,
    });
    expect(await screen.findByText("Distância: 5,2 km")).toBeInTheDocument();
    expect(screen.getByText("Frete: R$ 15,50")).toBeInTheDocument();
    expect(screen.getByText("Dentro da área de entrega")).toBeInTheDocument();
  });

  it("frete grátis aparece como Grátis", async () => {
    simular.mockResolvedValue({
      tipo: "ok",
      simulacao: { naArea: true, distanciaMetros: 1000, freteCentavos: 0, gratis: true },
    });
    render(<SimuladorDeFrete />);
    await rodar();
    expect(await screen.findByText("Frete: Grátis")).toBeInTheDocument();
  });

  it("fora da área avisa, com a distância quando existe", async () => {
    simular.mockResolvedValue({
      tipo: "ok",
      simulacao: { naArea: false, distanciaMetros: 30000 },
    });
    render(<SimuladorDeFrete />);
    await rodar();
    expect(await screen.findByText("Fora da área de entrega")).toBeInTheDocument();
    expect(screen.getByText("Distância: 30,0 km")).toBeInTheDocument();
  });

  it("desmarcar a origem pede o endereço e o envia", async () => {
    simular.mockResolvedValue({
      tipo: "ok",
      simulacao: { naArea: false, distanciaMetros: null },
    });
    render(<SimuladorDeFrete />);
    await userEvent.click(screen.getByLabelText(/Usar a origem/));
    await userEvent.type(screen.getByLabelText("CEP do destino"), "57035000");
    await userEvent.type(screen.getByLabelText("Rua do destino"), "Rua B");
    await userEvent.type(screen.getByLabelText("Número do destino"), "5");
    await userEvent.type(screen.getByLabelText("Bairro do destino"), "Centro");
    await userEvent.type(screen.getByLabelText("Cidade do destino"), "Maceió");
    await rodar();
    expect(simular).toHaveBeenCalledWith({
      destino: {
        tipo: "endereco",
        cep: "57035000",
        rua: "Rua B",
        numero: "5",
        bairro: "Centro",
        cidade: "Maceió",
      },
      subtotalCentavos: 0,
    });
    expect(await screen.findByText("Fora da área de entrega")).toBeInTheDocument();
  });

  it("endereço incompleto não chama a API", async () => {
    render(<SimuladorDeFrete />);
    await userEvent.click(screen.getByLabelText(/Usar a origem/));
    await rodar();
    expect(await screen.findByRole("alert")).toHaveTextContent("Confira o CEP");
    expect(simular).not.toHaveBeenCalled();
  });

  it("subtotal inválido não chama a API", async () => {
    render(<SimuladorDeFrete />);
    await userEvent.type(screen.getByLabelText("Subtotal (R$)"), "abc");
    await rodar();
    expect(await screen.findByRole("alert")).toHaveTextContent("subtotal");
    expect(simular).not.toHaveBeenCalled();
  });

  it("mapas fora do ar mostra a mensagem da spec", async () => {
    simular.mockResolvedValue({ tipo: "mapas-fora" });
    render(<SimuladorDeFrete />);
    await rodar();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não conseguimos calcular o frete agora. Tente de novo em instantes.",
    );
  });
});
