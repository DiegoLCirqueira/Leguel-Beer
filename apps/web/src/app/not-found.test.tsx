import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import NaoEncontrada, { metadata } from "./not-found";

describe("404 do site", () => {
  it("diz com palavras neutras que a página não existe e leva ao início", () => {
    render(<NaoEncontrada />);

    expect(screen.getByRole("heading", { level: 1, name: /Página não encontrada/ })).toBeVisible();
    expect(screen.getByText(/não encontramos/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voltar ao início" })).toHaveAttribute("href", "/");
  });

  it("não é indexada e tem título próprio", () => {
    expect(metadata.title).toBe("Página não encontrada | Leguelé Beer");
    expect(metadata.robots).toEqual({ index: false });
  });
});
