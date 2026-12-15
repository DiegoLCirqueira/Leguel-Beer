import type { MetadataRoute } from "next";
import { DESCRICAO_DO_SITE } from "@/lib/metadados";

/**
 * Manifest do site. O manifest é JSON lido fora da página e não enxerga as variáveis CSS, então as
 * cores são literais: iguais ao token `--color-fundo` de globals.css (o teste confere o valor).
 */
/* eslint-disable no-restricted-syntax */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Leguelé Beer",
    short_name: "Leguelé",
    description: DESCRICAO_DO_SITE,
    lang: "pt-BR",
    start_url: "/",
    display: "standalone",
    background_color: "#07120b",
    theme_color: "#07120b",
    icons: [{ src: "/icon.png", type: "image/png", sizes: "256x256" }],
  };
}
