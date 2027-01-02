import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EMAIL_DE_CONTATO } from "@/content/contato";
import { PRIVACIDADE } from "@/content/legal";

const { lerToken, redirecionar } = vi.hoisted(() => ({
  lerToken: vi.fn(),
  redirecionar: vi.fn((destino: string) => {
    throw new Error(`REDIRECT:${destino}`);
  }),
}));
vi.mock("@/lib/auth/servidor", () => ({ lerTokenDeAcesso: lerToken }));
vi.mock("next/navigation", () => ({ redirect: redirecionar }));

import Suporte, { metadata } from "./page";

beforeEach(() => lerToken.mockResolvedValue("t1"));

describe("/conta/suporte", () => {
  it("tem o título, o texto e o e-mail como link, sem nada no assunto nem no corpo", async () => {
    render(await Suporte());

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Suporte");
    expect(
      screen.getByText("Precisa de ajuda com a sua conta ou com um pedido? Escreva para a gente."),
    ).toBeInTheDocument();
    const link = screen.getByRole("link", { name: "diegopantanalstudio@gmail.com" });
    expect(link).toHaveAttribute("href", "mailto:diegopantanalstudio@gmail.com");
    expect(link).toHaveClass("min-h-11");
    expect(metadata.robots).toEqual({ index: false });
  });

  it("o e-mail é o mesmo da Política de Privacidade, lido de um lugar só", () => {
    expect(EMAIL_DE_CONTATO).toBe("diegopantanalstudio@gmail.com");
    expect(PRIVACIDADE.some((secao) => secao.texto.includes(EMAIL_DE_CONTATO))).toBe(true);
  });

  it("sem sessão leva a entrar e volta ao suporte", async () => {
    lerToken.mockResolvedValue(undefined);

    await expect(Suporte()).rejects.toThrow("REDIRECT:/entrar?retorno=%2Fconta%2Fsuporte");
  });
});
