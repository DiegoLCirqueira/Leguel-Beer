import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const cookieStore = vi.hoisted(() => ({ guest: false, session: false }));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      if (cookieStore.guest && name === "leguele_convidado") return { value: "1" };
      if (cookieStore.session && name === "lb_acesso") return { value: "acesso" };
      return undefined;
    },
  }),
}));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  }),
}));

vi.mock("@/components/home/destaques-servidor", () => ({
  DestaquesServidor: () => <section aria-label="Destaques de exemplo" />,
}));

vi.mock("@/components/home/faixa-de-categorias-servidor", () => ({
  FaixaDeCategoriasServidor: () => <nav aria-label="Categorias de exemplo" />,
}));

import Home from "./page";

describe("Home", () => {
  beforeEach(() => {
    cookieStore.guest = false;
    cookieStore.session = false;
  });

  it("sem sessão e sem escolher convidado, leva para a boas-vindas", async () => {
    await expect(Home()).rejects.toThrow("NEXT_REDIRECT:/boas-vindas");
  });

  it("quem continuou como convidado vê a home", async () => {
    cookieStore.guest = true;

    render(await Home());

    expect(screen.getByRole("heading", { level: 1, name: "Leguelé Beer" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Montar minha Geladeira" })).toHaveAttribute(
      "href",
      "/geladeira",
    );
    expect(screen.getByRole("navigation", { name: "Categorias de exemplo" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Destaques de exemplo" })).toBeInTheDocument();
  });

  it("quem está com a sessão ativa vê a home direto, sem a boas-vindas", async () => {
    cookieStore.session = true;

    render(await Home());

    expect(screen.getByRole("heading", { level: 1, name: "Leguelé Beer" })).toBeInTheDocument();
  });

  it("depois de trocar a senha mostra o aviso Senha alterada", async () => {
    cookieStore.session = true;

    render(await Home({ searchParams: Promise.resolve({ aviso: "senha-alterada" }) }));

    expect(screen.getByRole("status")).toHaveTextContent(
      "Senha alterada. Você já está na sua conta.",
    );
  });

  it("sem o parâmetro não mostra aviso", async () => {
    cookieStore.session = true;

    render(await Home());

    expect(screen.queryByRole("status")).toBeNull();
  });

  it("a home traz a seção de destaques depois do título principal", async () => {
    cookieStore.guest = true;

    render(await Home());

    expect(screen.getByRole("heading", { level: 1, name: "Leguelé Beer" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Destaques de exemplo" })).toBeInTheDocument();
  });

  it("o banner do catálogo fica entre a faixa de categorias e os destaques", async () => {
    cookieStore.guest = true;

    render(await Home());

    const categorias = screen.getByRole("navigation", { name: "Categorias de exemplo" });
    const banner = screen.getByRole("link", { name: "Ver o catálogo da Leguelé Beer" });
    const destaques = screen.getByRole("region", { name: "Destaques de exemplo" });
    const depois = Node.DOCUMENT_POSITION_FOLLOWING;
    expect(categorias.compareDocumentPosition(banner) & depois).toBeTruthy();
    expect(banner.compareDocumentPosition(destaques) & depois).toBeTruthy();
  });
});
