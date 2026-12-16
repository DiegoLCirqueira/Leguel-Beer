import type { NextConfig } from "next";
import { cabecalhosDeSeguranca, origemDoStorage } from "./src/lib/seguranca/cabecalhos";

const producao = process.env.NODE_ENV === "production";
const storage = origemDoStorage(process.env["SUPABASE_URL"]);
const urlDoStorage = storage ? new URL(storage) : undefined;

const nextConfig: NextConfig = {
  // 90 para imagens com degradê escuro e arte, que mostram banding e artefatos em 75.
  images: {
    qualities: [75, 90],
    // 31 dias: as imagens otimizadas mudam raramente.
    minimumCacheTTL: 31 * 24 * 60 * 60,
    // Fotos das cervejas enviadas pelo admin ficam no Storage público do Supabase.
    remotePatterns: urlDoStorage
      ? [
          {
            protocol: urlDoStorage.protocol === "https:" ? "https" : "http",
            hostname: urlDoStorage.hostname,
            ...(urlDoStorage.port ? { port: urlDoStorage.port } : {}),
            pathname: "/storage/v1/object/public/**",
          },
        ]
      : [],
  },
  // Sem o botão "N" que o Next mostra no canto da tela durante o desenvolvimento.
  devIndicators: false,
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: cabecalhosDeSeguranca(producao, storage) }];
  },
};

export default nextConfig;
