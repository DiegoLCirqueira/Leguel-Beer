import { exportacaoDeDadosSchema } from "@leguele/shared";
import { urlDaApi } from "@/lib/auth/config";
import { lerTokenDeAcesso } from "@/lib/auth/servidor";

export const dynamic = "force-dynamic";

/** A cópia reúne todos os pedidos: pode demorar mais que as outras leituras. */
const TEMPO_LIMITE_MS = 15_000;
const ARQUIVO_PADRAO = 'attachment; filename="leguele-meus-dados.json"';
const SEM_CACHE = { "Cache-Control": "no-store" };

/** O nome do arquivo vem da API, mas só segue se for simples ([\w.-]+); senão vale o padrão, fixo aqui. */
function disposicaoSegura(cabecalho: string | null): string {
  const nome = cabecalho?.match(/filename="([^"]+)"/)?.[1];
  return nome && /^[\w.-]+$/.test(nome) ? `attachment; filename="${nome}"` : ARQUIVO_PADRAO;
}

const falha = (status: number, erro: "sem-sessao" | "sem-perfil" | "limite" | "origem" | "erro") =>
  Response.json({ erro }, { status, headers: SEM_CACHE });

/**
 * Baixar a cópia dos dados da conta (LGPD). O token fica no cookie HttpOnly: só este servidor o lê e chama
 * `GET /me/dados`; o navegador recebe o arquivo (com o `Content-Disposition` da API) e nunca o token. Só
 * repassa o que confere com o formato da exportação; nada do corpo de um erro da API vai para o cliente.
 */
export async function GET(pedido: Request): Promise<Response> {
  // Cada pedido gasta o limite de 5 por hora da conta: só a própria página (mesma origem) pode fazê-lo,
  // não uma imagem ou um link de outro site. Navegadores sem o cabeçalho passam (a API confere o token).
  const origem = pedido.headers.get("Sec-Fetch-Site");
  if (origem && origem !== "same-origin") return falha(403, "origem");
  const token = await lerTokenDeAcesso();
  if (!token) return falha(401, "sem-sessao");
  try {
    const resposta = await fetch(`${urlDaApi()}/me/dados`, {
      cache: "no-store",
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
      headers: { Authorization: `Bearer ${token}` },
    });
    if (resposta.status === 401) return falha(401, "sem-sessao");
    if (resposta.status === 404) return falha(404, "sem-perfil");
    if (resposta.status === 429) return falha(429, "limite");
    if (!resposta.ok) return falha(502, "erro");
    const texto = await resposta.text();
    if (!exportacaoDeDadosSchema.safeParse(JSON.parse(texto)).success) return falha(502, "erro");
    return new Response(texto, {
      headers: {
        ...SEM_CACHE,
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": disposicaoSegura(resposta.headers.get("Content-Disposition")),
      },
    });
  } catch {
    return falha(502, "erro");
  }
}
