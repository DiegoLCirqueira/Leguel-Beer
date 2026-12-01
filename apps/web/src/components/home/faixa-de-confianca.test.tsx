import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FaixaDeConfianca } from "./faixa-de-confianca";

describe("FaixaDeConfianca", () => {
  it("mostra os três itens de confiança, em texto fixo e sem link", () => {
    render(<FaixaDeConfianca />);

    expect(screen.getByText("Produção Artesanal")).toBeInTheDocument();
    expect(screen.getByText("Ingredientes Selecionados")).toBeInTheDocument();
    expect(screen.getByText("Direto de Maceió/AL")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("os ícones e as folhagens são decorativos", () => {
    const { container } = render(<FaixaDeConfianca />);

    container.querySelectorAll("svg, img").forEach((el) => {
      expect(el.getAttribute("aria-hidden") === "true" || el.getAttribute("alt") === "").toBe(true);
    });
  });
});
