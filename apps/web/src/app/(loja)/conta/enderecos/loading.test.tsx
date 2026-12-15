import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CarregandoEnderecos from "./loading";

describe("carregamento de /conta/enderecos", () => {
  it("avisa o leitor de tela: Carregando seus endereços", () => {
    render(<CarregandoEnderecos />);

    expect(screen.getByRole("status")).toHaveTextContent("Carregando seus endereços");
  });
});
