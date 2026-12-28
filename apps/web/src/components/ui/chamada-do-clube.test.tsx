import { render, screen } from "@testing-library/react";
import axe from "axe-core";
import { describe, expect, it } from "vitest";
import { ChamadaDoClube } from "./index";

describe("ChamadaDoClube (LB-39)", () => {
  it("mostra o nome do Clube e o selo Em breve, e nada mais", () => {
    const { container } = render(<ChamadaDoClube />);

    expect(screen.getByText("Clube do Leguelé")).toBeInTheDocument();
    expect(screen.getByText("Em breve")).toBeInTheDocument();
    expect(container.textContent).toBe("Clube do LegueléEm breve");
  });

  it("é texto simples: sem link, botão, foco nem aviso; a coroa é decorativa", () => {
    const { container } = render(<ChamadaDoClube />);

    expect(container.querySelector("a, button, [tabindex], [role]")).toBeNull();
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("tem uma linha de 32 px e só aparece com 880 px de altura ou mais", () => {
    const { container } = render(<ChamadaDoClube />);

    expect(container.firstElementChild).toHaveClass("h-8", "[@media(max-height:879px)]:hidden");
  });

  it("não tem violações do axe", async () => {
    const { container } = render(<ChamadaDoClube />);

    const { violations } = await axe.run(container, {
      rules: { "color-contrast": { enabled: false } },
    });

    expect(violations).toEqual([]);
  });
});
