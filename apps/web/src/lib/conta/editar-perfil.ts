import { perfilResponseSchema, type PerfilResponse } from "@leguele/shared";
import { urlDaApi } from "@/lib/auth/config";

/** Uma API que não responde não pode deixar a tela esperando. */
const TEMPO_LIMITE_MS = 8000;

export type ResultadoDaEdicao =
  | { tipo: "ok"; perfil: PerfilResponse }
  | { tipo: "sem-sessao" }
  | { tipo: "sem-perfil" }
  | { tipo: "invalido" }
  | { tipo: "erro" };

/** Corpo de PUT /me/profile: só o que a tela edita; e-mail, id e papel vêm sempre da sessão. */
export type DadosDoPerfil = {
  nome: string;
  telefone: string | null;
  dataNascimento: string | null;
};

/** PUT /me/profile no servidor do site, com o token da sessão. Nunca lança. */
export async function editarPerfil(
  token: string,
  dados: DadosDoPerfil,
): Promise<ResultadoDaEdicao> {
  try {
    const resposta = await fetch(`${urlDaApi()}/me/profile`, {
      method: "PUT",
      cache: "no-store",
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(dados),
    });
    if (resposta.status === 401) return { tipo: "sem-sessao" };
    if (resposta.status === 404) return { tipo: "sem-perfil" };
    if (resposta.status === 400) return { tipo: "invalido" };
    if (!resposta.ok) return { tipo: "erro" };
    const lido = perfilResponseSchema.safeParse(await resposta.json());
    return lido.success ? { tipo: "ok", perfil: lido.data } : { tipo: "erro" };
  } catch {
    return { tipo: "erro" };
  }
}
