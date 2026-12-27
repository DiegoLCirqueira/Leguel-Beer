import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
  notFound: vi.fn(),
  usePathname: () => "/",
}));
vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("@/app/geladeira/actions", () => ({
  buscarGeladeiraDaContaAction: vi.fn(),
  enviarGeladeiraParaContaAction: vi.fn(),
  validarGeladeiraAction: vi.fn(),
}));

import { generateMetadata as metadadosDoCatalogo } from "./(loja)/catalogo/page";
import { metadata as geladeira } from "./(loja)/geladeira/page";
import { metadata as home } from "./(loja)/page";
import { metadata as boasVindas } from "./boas-vindas/page";
import { metadata as criarConta } from "./criar-conta/page";
import { metadata as entregas } from "./entregas/page";
import { metadata as entrar } from "./entrar/page";
import { metadata as recuperarSenha } from "./recuperar-senha/page";
import { metadata as privacidade } from "./privacidade/page";
import { metadata as termos } from "./termos/page";

const catalogo = await metadadosDoCatalogo({ searchParams: Promise.resolve({}) });

describe("metadados das páginas públicas", () => {
  it.each([
    ["home", home, "Leguelé Beer", "/"],
    ["catálogo", catalogo, "Catálogo | Leguelé Beer", "/catalogo"],
    ["geladeira", geladeira, "Geladeira | Leguelé Beer", "/geladeira"],
    ["entregas", entregas, "Entregas | Leguelé Beer", "/entregas"],
    ["termos", termos, "Termos de Uso | Leguelé Beer", "/termos"],
    ["privacidade", privacidade, "Política de Privacidade | Leguelé Beer", "/privacidade"],
  ])("%s tem título, descrição, canônico e Open Graph próprios", (_nome, m, titulo, caminho) => {
    expect(m.title).toBe(titulo);
    expect(String(m.description).length).toBeGreaterThan(30);
    expect(m.alternates).toEqual({ canonical: caminho });
    expect(m.openGraph).toMatchObject({ title: titulo, url: caminho, locale: "pt_BR" });
    expect(m.twitter).toMatchObject({ card: "summary", title: titulo });
  });

  it("nenhuma descrição afirma loja real, entrega ou venda", () => {
    for (const m of [home, catalogo, geladeira, entregas, termos, privacidade]) {
      expect(String(m.description)).not.toMatch(/compre|frete grátis|entregamos|loja oficial/i);
    }
  });

  it.each([
    ["entrar", entrar],
    ["criar conta", criarConta],
    ["recuperar senha", recuperarSenha],
    ["boas-vindas", boasVindas],
  ])("%s é formulário público sem conteúdo: noindex", (_nome, m) => {
    expect(m.robots).toEqual({ index: false });
  });
});
