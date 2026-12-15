import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CarregandoAdmin from "./loading";

describe("carregamento do admin", () => {
  it("avisa o leitor de tela e mostra blocos de esqueleto, sem texto visível", () => {
    const { container } = render(<CarregandoAdmin />);

    expect(screen.getByRole("status")).toHaveTextContent("Carregando");
    expect(
      container.querySelectorAll('[aria-hidden="true"].animate-pulse').length,
    ).toBeGreaterThanOrEqual(3);
  });
});
