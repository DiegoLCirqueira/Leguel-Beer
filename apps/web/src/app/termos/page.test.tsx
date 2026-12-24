import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Termos from "./page";

describe("/termos", () => {
  it("mostra os Termos de Uso com as seis seções, a data e o rodapé", () => {
    render(<Termos />);

    expect(screen.getByRole("heading", { level: 1, name: "Termos de Uso" })).toBeInTheDocument();
    expect(screen.getByText(/Última atualização:/)).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "1. Sobre este site.",
      "2. Maioridade.",
      "3. Conta.",
      "4. Uso permitido.",
      "5. Disponibilidade.",
      "6. Mudanças nestes termos.",
    ]);
    expect(
      screen.getByText(
        /Este é um projeto de portfólio, sem fins lucrativos: a cervejaria, os produtos, os preços e os dados da empresa são fictícios\./,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/o pagamento é apenas visual, sem provedor de pagamento/),
    ).toBeInTheDocument();
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
  });

  it("diz que o cadastro pede a data de nascimento só para conferir a maioridade", () => {
    render(<Termos />);

    expect(
      screen.getByText(
        /nome, e-mail, data de nascimento \(só para conferir a maioridade\) e senha/,
      ),
    ).toBeInTheDocument();
  });

  it("a frase de apoio é neutra e não contradiz o texto legal", () => {
    render(<Termos />);

    expect(screen.getByText("Confira os termos de uso deste site.")).toBeInTheDocument();
  });
});
