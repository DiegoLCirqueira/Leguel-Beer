import type { Metadata } from "next";

export const NOME_DO_SITE = "Leguelé Beer";

/** Projeto de portfólio (ADR-020): a descrição nunca sugere loja real, venda ou entrega. */
export const DESCRICAO_DO_SITE =
  "Projeto de portfólio sem fins lucrativos: catálogo de cervejas artesanais e uma Geladeira para montar o pedido. Nenhum pagamento é real.";

/** Logo do site, usado como imagem de compartilhamento quando a página não tem a sua. */
const IMAGEM_DO_SITE = "/icon.png";

/** Origem pública vinda da configuração (SITE_URL); fora de produção, sem ela, vale o endereço local. */
export function origemDoSite(): URL {
  const configurada = process.env.SITE_URL?.replace(/\/+$/, "");
  return new URL(configurada || "http://localhost:3000");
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
    images: [{ url: IMAGEM_DO_SITE }],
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
  imagem = IMAGEM_DO_SITE,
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
      images: [{ url: imagem }],
    },
    twitter: { card: "summary", title: completo, description: descricao, images: [imagem] },
    ...(indexar ? {} : { robots: { index: false } }),
  };
}
