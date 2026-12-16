export interface Cabecalho {
  key: string;
  value: string;
}

/**
 * CSP do site. O Next injeta scripts inline para hidratar, e esta versão não usa nonce, então
 * 'unsafe-inline' fica em script-src e style-src. Todo o tráfego do navegador vai para o próprio
 * site (ViaCEP, Supabase e API são chamados no servidor); imagens vêm de /public, data: e blob:
 * (a foto do admin é reduzida no navegador antes do envio).
 */
export function politicaDeConteudo(producao: boolean, origemStorage?: string): string {
  const scripts = ["'self'", "'unsafe-inline'", ...(producao ? [] : ["'unsafe-eval'"])];
  const imagens = ["'self'", "data:", "blob:", ...(origemStorage ? [origemStorage] : [])];
  return [
    "default-src 'self'",
    `script-src ${scripts.join(" ")}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src ${imagens.join(" ")}`,
    "font-src 'self' data:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

const RECURSOS_DESLIGADOS = [
  "camera",
  "microphone",
  "geolocation",
  "payment",
  "usb",
  "accelerometer",
  "gyroscope",
  "magnetometer",
];

/**
 * Origem pública do Storage do Supabase (onde ficam as fotos das cervejas), derivada de SUPABASE_URL.
 * Em produção só https; http só no desenvolvimento local.
 */
export function origemDoStorage(
  supabaseUrl: string | undefined,
  producao: boolean,
): string | undefined {
  if (!supabaseUrl) return undefined;
  try {
    const url = new URL(supabaseUrl);
    if (url.protocol === "https:" || (!producao && url.protocol === "http:")) return url.origin;
  } catch {
    // URL inválida: sem origem extra.
  }
  return undefined;
}

export function cabecalhosDeSeguranca(producao: boolean, origemStorage?: string): Cabecalho[] {
  return [
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Permissions-Policy", value: RECURSOS_DESLIGADOS.map((r) => `${r}=()`).join(", ") },
    { key: "Content-Security-Policy", value: politicaDeConteudo(producao, origemStorage) },
  ];
}
