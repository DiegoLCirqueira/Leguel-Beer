import { catalogoResponseSchema, type CervejaCard } from "@leguele/shared";
import { urlDaApi } from "@/lib/auth/config";
import { buscarComLimite } from "./fetch-com-limite";

/** Prazo curto: as sugestões são um extra e não podem segurar nada se a API estiver lenta. */
const PRAZO_MS = 3000;
const MAXIMO_DE_SUGESTOES = 4;

/**
 * Cervejas disponíveis da mesma categoria (GET /catalogo?categoria=...&disponiveis=true), sem a própria
 * cerveja e até 4. Nunca lança: falha, corpo fora do contrato ou prazo estourado viram lista vazia.
 */
export async function buscarDoMesmoEstilo(
  categoria: string,
  slugAtual: string,
): Promise<CervejaCard[]> {
  const query = new URLSearchParams({ categoria, disponiveis: "true" });
  try {
    return await buscarComLimite(
      `${urlDaApi()}/catalogo?${query.toString()}`,
      async (resposta) => {
        if (!resposta.ok) return [];
        const corpo = catalogoResponseSchema.safeParse(await resposta.json());
        if (!corpo.success) return [];
        return corpo.data.itens
          .filter((cerveja) => cerveja.slug !== slugAtual)
          .slice(0, MAXIMO_DE_SUGESTOES);
      },
      PRAZO_MS,
    );
  } catch {
    return [];
  }
}
