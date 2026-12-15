import { perfilResponseSchema, type PerfilResponse } from "@leguele/shared";
import { urlDaApi } from "@/lib/auth/config";

export type ResultadoDoPerfil =
  | { tipo: "ok"; perfil: PerfilResponse }
  | { tipo: "sem-sessao" }
  | { tipo: "sem-perfil" }
  | { tipo: "erro" };

/** Uma API que não responde não pode deixar a tela esperando. */
const TEMPO_LIMITE_MS = 8000;

/** GET /me/profile no servidor do site, com o token da sessão. Nunca lança. */
export async function buscarPerfil(token: string): Promise<ResultadoDoPerfil> {
  try {
    const resposta = await fetch(`${urlDaApi()}/me/profile`, {
      cache: "no-store",
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
      headers: { Authorization: `Bearer ${token}` },
    });
    if (resposta.status === 401) return { tipo: "sem-sessao" };
    if (resposta.status === 404) return { tipo: "sem-perfil" };
    if (!resposta.ok) return { tipo: "erro" };
    const lido = perfilResponseSchema.safeParse(await resposta.json());
    return lido.success ? { tipo: "ok", perfil: lido.data } : { tipo: "erro" };
  } catch {
    return { tipo: "erro" };
  }
}
