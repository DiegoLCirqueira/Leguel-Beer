import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import ErroDaPagina from "./error";

afterEach(() => vi.restoreAllMocks());

describe("500 do site (error.tsx)", () => {
  it("mostra uma mensagem neutra, sem vazar o texto do erro", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    render(<ErroDaPagina error={new Error("senha do banco: x")} reset={vi.fn()} />);

    expect(screen.getByRole("heading", { level: 1, name: "Algo deu errado" })).toBeVisible();
    expect(screen.queryByText(/senha do banco/)).toBeNull();
  });

  it("Tentar de novo chama o reset e Voltar ao início leva à home", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const reset = vi.fn();
    render(<ErroDaPagina error={new Error("x")} reset={reset} />);

    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(reset).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("link", { name: "Voltar ao início" })).toHaveAttribute("href", "/");
  });

  it("ao cair na página de erro o foco vai ao título, e não fica no body", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    render(<ErroDaPagina error={new Error("x")} reset={vi.fn()} />);

    expect(screen.getByRole("heading", { level: 1, name: "Algo deu errado" })).toHaveFocus();
  });

  it("registra o erro no console para quem for investigar", () => {
    const registro = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const erro = new Error("falhou");
    render(<ErroDaPagina error={erro} reset={vi.fn()} />);

    expect(registro).toHaveBeenCalledWith(erro);
  });
});
