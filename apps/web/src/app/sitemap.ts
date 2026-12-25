import type { MetadataRoute } from "next";
import { origemDoSite } from "@/lib/metadados";

/**
 * Só as páginas que respondem 200 sem o cookie de maioridade. As demais (/, /catalogo, /geladeira,
 * /entregas) ficam atrás da confirmação de maioridade (307 para /maioridade, fechada no robots.txt),
 * então um buscador não as alcança e listá-las no sitemap só geraria redirecionamentos.
 */
const CAMINHOS = ["/termos", "/privacidade"];

export default function sitemap(): MetadataRoute.Sitemap {
  const origem = origemDoSite().origin;
  return CAMINHOS.map((caminho) => ({ url: `${origem}${caminho}` }));
}
