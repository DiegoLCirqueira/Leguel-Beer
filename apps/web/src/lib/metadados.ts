import type { Metadata, Viewport } from "next";

export const NOME_DO_SITE = "Leguelé Beer";

/** Projeto de portfólio (ADR-020): a descrição nunca sugere loja real, venda ou entrega. */
export const DESCRICAO_DO_SITE =
  "Projeto de portfólio sem fins lucrativos: catálogo de cervejas artesanais e uma Geladeira para montar o pedido. Nenhum pagamento é real.";

/** Logo do site, usado como imagem de compartilhamento quando a página não tem a sua. */
const IMAGEM_DO_SITE = "/icon.png";
/** O logo tem 256 x 256 (app/icon.png): declarar o tamanho poupa o preview de adivinhar. */
const LOGO_PARA_COMPARTILHAR = { url: IMAGEM_DO_SITE, width: 256, height: 256 };

/**
 * Viewport do layout raiz. `themeColor` pinta a barra do navegador no celular; é literal, como no
 * manifest, e igual ao token `--color-fundo` de globals.css (o teste confere o valor).
 */
/* eslint-disable no-restricted-syntax */
export const viewportDoSite: Viewport = {
  colorScheme: "dark",
  viewportFit: "cover",
  themeColor: "#07120b",
};
/* eslint-enable no-restricted-syntax */

/**
 * Origem pública vinda da configuração (SITE_URL). Em produção a falta dela é erro de configuração
 * e falha alto (links canônicos e de compartilhamento não podem apontar para o localhost); fora
 * dela, e no preview da Vercel (SITE_URL só existe em Production), vale o endereço local.
 */
export function origemDoSite(): URL {
  const configurada = process.env.SITE_URL?.replace(/\/+$/, "");
  if (configurada) return new URL(configurada);
  if (process.env.NODE_ENV === "production" && process.env.VERCEL_ENV !== "preview") {
    throw new Error("SITE_URL é obrigatória em produção (endereço público do Leguelé Beer).");
  }
  return new URL("http://localhost:3000");
}

/** Metadados do layout raiz: valem para toda página que não os troque. */
export const metadadosDoSite: Metadata = {
  metadataBase: origemDoSite(),
  title: NOME_DO_SITE,
  description: DESCRICAO_DO_SITE,
  applicationName: NOME_DO_SITE,
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: NOME_DO_SITE,
    title: NOME_DO_SITE,
    description: DESCRICAO_DO_SITE,
    images: [LOGO_PARA_COMPARTILHAR],
  },
  twitter: { card: "summary", title: NOME_DO_SITE, description: DESCRICAO_DO_SITE },
};

type Pagina = {
  /** Sem a marca: ela entra sozinha. Para a home use `NOME_DO_SITE`. */
  titulo: string;
  descricao: string;
  caminho: string;
  imagem?: string;
  /** Falso em páginas privadas ou sem conteúdo próprio. */
  indexar?: boolean;
};

/**
 * Metadados de uma página pública. O Open Graph e o Twitter são repetidos por inteiro porque o
 * Next substitui (não mescla) os do layout quando a página define os seus.
 */
export function metadadosDaPagina({
  titulo,
  descricao,
  caminho,
  imagem,
  indexar = true,
}: Pagina): Metadata {
  const completo = titulo === NOME_DO_SITE ? titulo : `${titulo} | ${NOME_DO_SITE}`;
  return {
    title: completo,
    description: descricao,
    alternates: { canonical: caminho },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      siteName: NOME_DO_SITE,
      title: completo,
      description: descricao,
      url: caminho,
      images: [imagem ? { url: imagem } : LOGO_PARA_COMPARTILHAR],
    },
    twitter: {
      card: "summary",
      title: completo,
      description: descricao,
      images: [imagem ?? IMAGEM_DO_SITE],
    },
    ...(indexar ? {} : { robots: { index: false } }),
  };
}
