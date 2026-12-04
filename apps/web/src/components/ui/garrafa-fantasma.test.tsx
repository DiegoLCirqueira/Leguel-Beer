import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GarrafaFantasma } from "./garrafa-fantasma";

describe("GarrafaFantasma", () => {
  it("é só o desenho da posição livre: não é botão nem link e o leitor de tela o ignora", () => {
    const { container } = render(<GarrafaFantasma />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });
});
