import { numerosDoAdminSchema, type NumerosDoAdmin } from "@leguele/shared";
import { urlDaApi } from "@/lib/auth/config";

export type ResultadoDosNumeros =
  { tipo: "ok"; numeros: NumerosDoAdmin } | { tipo: "sem-sessao" } | { tipo: "erro" };

/** Uma API que não responde não pode deixar a tela esperando. */
const TEMPO_LIMITE_MS = 8000;

/** GET /admin/numeros no servidor do site, com o token da sessão (a API confere o papel). Nunca lança. */
export async function buscarNumerosDoAdmin(
  token: string,
  dias: number,
): Promise<ResultadoDosNumeros> {
  try {
    const resposta = await fetch(`${urlDaApi()}/admin/numeros?dias=${dias}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
      headers: { Authorization: `Bearer ${token}` },
    });
    if (resposta.status === 401) return { tipo: "sem-sessao" };
    if (!resposta.ok) return { tipo: "erro" };
    const lido = numerosDoAdminSchema.safeParse(await resposta.json());
    return lido.success ? { tipo: "ok", numeros: lido.data } : { tipo: "erro" };
  } catch {
    return { tipo: "erro" };
  }
}
