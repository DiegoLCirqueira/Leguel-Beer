import { configuracaoPublicaDeEntregaSchema } from "@leguele/shared";
import { urlDaApi } from "@/lib/auth/config";
import { buscarComLimite } from "@/lib/catalogo/fetch-com-limite";

/** Prazo curto: a linha é decorativa e não pode segurar a página se a API estiver lenta. */
const PRAZO_MS = 3000;

/**
 * GET /entrega/configuracao (público) no servidor: o mínimo, em centavos, a partir do qual o frete é
 * grátis. Nunca lança: qualquer falha vira `null` e a tela cai na linha fixa de hoje.
 */
export async function buscarFreteGratisMinimo(): Promise<number | null> {
  try {
    return await buscarComLimite(
      `${urlDaApi()}/entrega/configuracao`,
      async (resposta) => {
        if (!resposta.ok) return null;
        const corpo = configuracaoPublicaDeEntregaSchema.safeParse(await resposta.json());
        return corpo.success ? corpo.data.freteGratisMinimoCentavos : null;
      },
      PRAZO_MS,
    );
  } catch {
    return null;
  }
}
