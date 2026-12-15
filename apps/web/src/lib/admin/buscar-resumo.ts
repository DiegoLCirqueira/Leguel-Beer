import { resumoDoAdminSchema, type ResumoDoAdmin } from "@leguele/shared";
import { urlDaApi } from "@/lib/auth/config";

export type ResultadoDoResumo =
  { tipo: "ok"; resumo: ResumoDoAdmin } | { tipo: "sem-sessao" } | { tipo: "erro" };

/** Uma API que não responde não pode deixar a tela esperando. */
const TEMPO_LIMITE_MS = 8000;

/** GET /admin/resumo no servidor do site, com o token da sessão (a API confere o papel). Nunca lança. */
export async function buscarResumoDoAdmin(token: string): Promise<ResultadoDoResumo> {
  try {
    const resposta = await fetch(`${urlDaApi()}/admin/resumo`, {
      cache: "no-store",
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
      headers: { Authorization: `Bearer ${token}` },
    });
    if (resposta.status === 401) return { tipo: "sem-sessao" };
    if (!resposta.ok) return { tipo: "erro" };
    const lido = resumoDoAdminSchema.safeParse(await resposta.json());
    return lido.success ? { tipo: "ok", resumo: lido.data } : { tipo: "erro" };
  } catch {
    return { tipo: "erro" };
  }
}
