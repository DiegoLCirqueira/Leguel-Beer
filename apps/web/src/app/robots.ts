import type { MetadataRoute } from "next";
import { origemDoSite } from "@/lib/metadados";

/** Só o que é público entra nos buscadores; conta, admin, checkout, pedido e os formulários de acesso ficam fechados. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/conta",
          "/checkout",
          "/pedido",
          "/auth",
          "/entrar",
          "/criar-conta",
          "/recuperar-senha",
          "/nova-senha",
          "/boas-vindas",
          "/maioridade",
        ],
      },
    ],
    sitemap: `${origemDoSite().origin}/sitemap.xml`,
  };
}
