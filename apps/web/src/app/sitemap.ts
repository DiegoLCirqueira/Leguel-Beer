import type { MetadataRoute } from "next";
import { origemDoSite } from "@/lib/metadados";

/** Páginas públicas indexáveis, as mesmas que o robots.txt libera; conta, admin, checkout e acesso ficam de fora. */
const CAMINHOS = ["/", "/catalogo", "/geladeira", "/entregas", "/termos", "/privacidade"];

export default function sitemap(): MetadataRoute.Sitemap {
  const origem = origemDoSite().origin;
  return CAMINHOS.map((caminho) => ({
    url: caminho === "/" ? `${origem}/` : `${origem}${caminho}`,
  }));
}
