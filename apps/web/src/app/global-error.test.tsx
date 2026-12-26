import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import ErroGlobal from "./global-error";

describe("global-error.tsx (falha no layout raiz)", () => {
  const html = () => renderToStaticMarkup(<ErroGlobal error={new Error("x")} reset={vi.fn()} />);

  it("traz o próprio html em pt-BR, porque o layout raiz caiu", () => {
    expect(html()).toMatch(/^<html lang="pt-BR"/);
    expect(html()).toContain("<body");
  });

  it("o título é focável por código (tabindex -1), para o foco ir a ele ao montar", () => {
    expect(html()).toMatch(/<h1[^>]*tabindex="-1"/);
  });

  it("mostra a mensagem neutra e os dois caminhos de saída", () => {
    const marcado = html();

    expect(marcado).toContain("Algo deu errado");
    expect(marcado).toContain("Tentar de novo");
    expect(marcado).toContain('href="/"');
    expect(marcado).toContain("Voltar ao início");
    expect(marcado).not.toContain("<script");
  });
});
