import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DESCRICAO_DO_SITE,
  metadadosDaPagina,
  metadadosDoSite,
  origemDoSite,
  viewportDoSite,
} from "./metadados";

afterEach(() => vi.unstubAllEnvs());

describe("origemDoSite", () => {
  it("usa SITE_URL sem barra final", () => {
    vi.stubEnv("SITE_URL", "https://leguele.exemplo.com.br/");

    expect(origemDoSite().href).toBe("https://leguele.exemplo.com.br/");
  });

  it("sem SITE_URL, fora de produção, vale o endereço local", () => {
    vi.stubEnv("SITE_URL", "");

    expect(origemDoSite().href).toBe("http://localhost:3000/");
  });

  it("em produção sem SITE_URL falha alto, em vez de apontar os links para o localhost", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SITE_URL", "");

    expect(() => origemDoSite()).toThrow(/SITE_URL é obrigatória em produção/);
  });

  it("em produção com SITE_URL segue normal", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SITE_URL", "https://leguele.exemplo.com.br");

    expect(origemDoSite().href).toBe("https://leguele.exemplo.com.br/");
  });

  it("no preview da Vercel (SITE_URL só existe em Production) o build não quebra", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("SITE_URL", "");

    expect(origemDoSite().href).toBe("http://localhost:3000/");
  });
});

describe("metadados do site", () => {
  it("a descrição diz que é portfólio sem fins lucrativos e não promete venda real", () => {
    expect(DESCRICAO_DO_SITE).toMatch(/portfólio/i);
    expect(DESCRICAO_DO_SITE).toMatch(/sem fins lucrativos/i);
    expect(DESCRICAO_DO_SITE).not.toMatch(/compre|entrega em|frete grátis|oficial/i);
  });

  it("o layout raiz define base, descrição, Open Graph em pt-BR, Twitter card, manifest e ícones", () => {
    expect(metadadosDoSite.metadataBase).toBeInstanceOf(URL);
    expect(metadadosDoSite.description).toBe(DESCRICAO_DO_SITE);
    expect(metadadosDoSite.applicationName).toBe("Leguelé Beer");
    expect(metadadosDoSite.openGraph).toMatchObject({
      type: "website",
      locale: "pt_BR",
      siteName: "Leguelé Beer",
    });
    expect(metadadosDoSite.twitter).toMatchObject({ card: "summary" });
  });
});

describe("viewport do site", () => {
  it("a cor do tema do navegador (barra do celular) é a cor de fundo do site", () => {
    const css = readFileSync(resolve(process.cwd(), "src/app/globals.css"), "utf8");
    const fundo = /--color-fundo:\s*(#[0-9a-f]{6})/i.exec(css)?.[1];

    expect(fundo).toBeDefined();
    expect(viewportDoSite.themeColor).toBe(fundo);
    expect(viewportDoSite).toMatchObject({ colorScheme: "dark", viewportFit: "cover" });
  });

  it("a imagem de compartilhamento padrão (o logo) declara 256 x 256, para os previews não adivinharem", () => {
    expect(metadadosDoSite.openGraph).toMatchObject({
      images: [{ url: "/icon.png", width: 256, height: 256 }],
    });
    expect(
      metadadosDaPagina({ titulo: "X", descricao: "y", caminho: "/x" }).openGraph,
    ).toMatchObject({
      images: [{ url: "/icon.png", width: 256, height: 256 }],
    });
  });
});

describe("metadadosDaPagina", () => {
  const pagina = metadadosDaPagina({
    titulo: "Catálogo",
    descricao: "Veja as cervejas do projeto.",
    caminho: "/catalogo",
  });

  it("título com a marca, descrição e endereço canônico", () => {
    expect(pagina.title).toBe("Catálogo | Leguelé Beer");
    expect(pagina.description).toBe("Veja as cervejas do projeto.");
    expect(pagina.alternates).toEqual({ canonical: "/catalogo" });
  });

  it("o Open Graph e o Twitter repetem título e descrição, porque a página substitui os do layout", () => {
    expect(pagina.openGraph).toMatchObject({
      title: "Catálogo | Leguelé Beer",
      description: "Veja as cervejas do projeto.",
      url: "/catalogo",
      type: "website",
      locale: "pt_BR",
      siteName: "Leguelé Beer",
    });
    expect(pagina.twitter).toMatchObject({
      card: "summary",
      title: "Catálogo | Leguelé Beer",
      description: "Veja as cervejas do projeto.",
    });
  });

  it("a imagem da página (a cerveja) vai no Open Graph e no Twitter; sem ela vale o logo", () => {
    const com = metadadosDaPagina({
      titulo: "Maré Alta",
      descricao: "IPA.",
      caminho: "/catalogo/mare-alta",
      imagem: "/cervejas/mare-alta.webp",
    });

    expect(com.openGraph).toMatchObject({ images: [{ url: "/cervejas/mare-alta.webp" }] });
    expect(com.twitter).toMatchObject({ images: ["/cervejas/mare-alta.webp"] });
    expect(pagina.openGraph).toMatchObject({ images: [{ url: "/icon.png" }] });
  });

  it("páginas privadas pedem noindex", () => {
    const privada = metadadosDaPagina({
      titulo: "X",
      descricao: "Y",
      caminho: "/x",
      indexar: false,
    });

    expect(privada.robots).toEqual({ index: false });
    expect(pagina.robots).toBeUndefined();
  });
});
