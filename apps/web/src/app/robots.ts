import type { MetadataRoute } from "next";

/** Só o que é público entra nos buscadores; conta, admin, checkout e pedido ficam fechados. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/conta", "/checkout", "/pedido", "/auth"],
      },
    ],
  };
}
