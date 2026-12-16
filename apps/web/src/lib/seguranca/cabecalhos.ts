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
export function politicaDeConteudo(producao: boolean): string {
  const scripts = ["'self'", "'unsafe-inline'", ...(producao ? [] : ["'unsafe-eval'"])];
  return [
    "default-src 'self'",
    `script-src ${scripts.join(" ")}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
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

export function cabecalhosDeSeguranca(producao: boolean): Cabecalho[] {
  return [
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Permissions-Policy", value: RECURSOS_DESLIGADOS.map((r) => `${r}=()`).join(", ") },
    { key: "Content-Security-Policy", value: politicaDeConteudo(producao) },
  ];
}
