import { describe, expect, it, vi } from "vitest";
import nextConfig from "../../../next.config";
import { cabecalhosDeSeguranca, origemDoStorage, politicaDeConteudo } from "./cabecalhos";

const valor = (nome: string, producao = true) =>
  cabecalhosDeSeguranca(producao).find((h) => h.key === nome)?.value;

describe("cabeçalhos de segurança", () => {
  it("fixa os cabeçalhos simples", () => {
    expect(valor("X-Content-Type-Options")).toBe("nosniff");
    expect(valor("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(valor("X-Frame-Options")).toBe("DENY");
  });

  it("a Permissions-Policy desliga os recursos que o site não usa", () => {
    const politica = valor("Permissions-Policy") ?? "";
    for (const recurso of ["camera", "microphone", "geolocation", "payment", "usb"]) {
      expect(politica).toContain(`${recurso}=()`);
    }
  });

  it("a CSP bloqueia embed, base e formulário externos e só conecta ao próprio site", () => {
    const csp = valor("Content-Security-Policy") ?? "";
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("connect-src 'self'");
  });

  it("'unsafe-eval' só existe fora da produção (o dev do Next precisa dele)", () => {
    expect(politicaDeConteudo(true)).not.toContain("'unsafe-eval'");
    expect(politicaDeConteudo(false)).toContain("'unsafe-eval'");
  });

  it("o next.config esconde o X-Powered-By e aplica os cabeçalhos em todas as rotas", async () => {
    expect(nextConfig.poweredByHeader).toBe(false);
    const regras = (await nextConfig.headers?.()) ?? [];
    expect(regras).toHaveLength(1);
    expect(regras[0]?.source).toBe("/:path*");
    expect(regras[0]?.headers.map((h) => h.key)).toContain("Content-Security-Policy");
  });

  describe("origem do Storage (fotos das cervejas)", () => {
    it("vem de SUPABASE_URL, só a origem; https sempre, http só para loopback", () => {
      for (const producao of [true, false]) {
        expect(origemDoStorage("https://abc.supabase.co/rest/v1", producao)).toBe(
          "https://abc.supabase.co",
        );
        expect(origemDoStorage("http://127.0.0.1:54321", producao)).toBe("http://127.0.0.1:54321");
        expect(origemDoStorage("http://localhost:54321", producao)).toBe("http://localhost:54321");
        expect(origemDoStorage("http://abc.supabase.co", producao)).toBeUndefined();
        expect(origemDoStorage("http://127.0.0.1.evil.com", producao)).toBeUndefined();
        expect(origemDoStorage("lixo", producao)).toBeUndefined();
        expect(origemDoStorage(undefined, producao)).toBeUndefined();
      }
    });

    it("entra no img-src da CSP; sem ela, o img-src fica só com o próprio site", () => {
      expect(politicaDeConteudo(true, "https://abc.supabase.co")).toContain(
        "img-src 'self' data: blob: https://abc.supabase.co;",
      );
      expect(politicaDeConteudo(true)).toContain("img-src 'self' data: blob:;");
    });

    it("o next.config libera o host do Storage para o next/image", async () => {
      vi.stubEnv("SUPABASE_URL", "https://abc.supabase.co");
      vi.resetModules();
      const { default: config } = await import("../../../next.config");
      vi.unstubAllEnvs();
      expect(config.images?.remotePatterns).toEqual([
        {
          protocol: "https",
          hostname: "abc.supabase.co",
          pathname: "/storage/v1/object/public/**",
        },
      ]);
    });
  });
});
