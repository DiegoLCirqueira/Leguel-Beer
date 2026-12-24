import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Privacidade from "./page";

describe("/privacidade", () => {
  it("mostra a Política de Privacidade com as oito seções, o responsável e o contato", () => {
    render(<Privacidade />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Política de Privacidade" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Última atualização:/)).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(8);
    expect(
      screen.getByText(/Diego Lins Cirqueira, autor do projeto\..*diegopantanalstudio@gmail\.com/),
    ).toBeInTheDocument();
    expect(screen.getByText(/Lei Geral de Proteção de Dados \(LGPD\)/)).toBeInTheDocument();
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
  });

  it("declara a data de nascimento do cadastro e que ela serve só para conferir a maioridade", () => {
    render(<Privacidade />);

    expect(
      screen.getByText(/nome, e-mail, data de nascimento, só para conferir a maioridade, e senha/),
    ).toBeInTheDocument();
  });

  it("a frase de apoio é neutra e não contradiz o texto legal", () => {
    render(<Privacidade />);

    expect(
      screen.getByText("Entenda quais dados coletamos e para que os usamos."),
    ).toBeInTheDocument();
  });
});
