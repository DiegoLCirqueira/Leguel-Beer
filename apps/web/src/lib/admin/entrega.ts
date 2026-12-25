import {
  configuracoesDeEntregaDoAdminSchema,
  simulacaoDeFreteSchema,
  type ConfiguracoesDeEntrega,
  type ConfiguracoesDeEntregaDoAdmin,
  type SimularFrete,
  type SimulacaoDeFrete,
} from "@leguele/shared";
import { urlDaApi } from "@/lib/auth/config";

/** A API espera até 8 s pelos mapas ao salvar; o site espera um pouco mais que ela. */
const TEMPO_LIMITE_MS = 10000;

const pedir = (caminho: string, token: string, extras: RequestInit = {}) =>
  fetch(`${urlDaApi()}${caminho}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    ...extras,
    headers: { Authorization: `Bearer ${token}`, ...(extras.headers as object) },
  });

const comJson = (corpo: unknown): RequestInit => ({
  body: JSON.stringify(corpo),
  headers: { "Content-Type": "application/json" },
});

type Falha =
  | { tipo: "sem-sessao" }
  | { tipo: "invalido" }
  | { tipo: "endereco-nao-localizado" }
  | { tipo: "mapas-fora" }
  /** 429: a API limita as escritas do admin por minuto. */
  | { tipo: "limite" }
  | { tipo: "erro" };

/** Status de erro das rotas de entrega: 401 sem sessão, 400 fora da faixa, 422 e 503 dos mapas. */
function falhaDoStatus(status: number): Falha {
  if (status === 401) return { tipo: "sem-sessao" };
  if (status === 400) return { tipo: "invalido" };
  if (status === 422) return { tipo: "endereco-nao-localizado" };
  if (status === 503) return { tipo: "mapas-fora" };
  if (status === 429) return { tipo: "limite" };
  return { tipo: "erro" };
}

export type ResultadoDaEntrega =
  | { tipo: "ok"; configuracoes: ConfiguracoesDeEntregaDoAdmin }
  | { tipo: "sem-sessao" }
  | { tipo: "erro" };

/** GET /admin/entrega: as configurações salvas (a origem vem `null` até o admin editá-la). Nunca lança. */
export async function buscarEntrega(token: string): Promise<ResultadoDaEntrega> {
  try {
    const resposta = await pedir("/admin/entrega", token);
    if (resposta.status === 401) return { tipo: "sem-sessao" };
    if (!resposta.ok) return { tipo: "erro" };
    const lido = configuracoesDeEntregaDoAdminSchema.safeParse(await resposta.json());
    return lido.success ? { tipo: "ok", configuracoes: lido.data } : { tipo: "erro" };
  } catch {
    return { tipo: "erro" };
  }
}

export type ResultadoDoSalvar =
  { tipo: "ok"; configuracoes: ConfiguracoesDeEntregaDoAdmin } | Falha;

/** PUT /admin/entrega: salva tudo; mapas fora do ar (503) ou endereço não localizado (422) não salvam nada. */
export async function salvarEntrega(
  token: string,
  configuracoes: ConfiguracoesDeEntrega,
): Promise<ResultadoDoSalvar> {
  try {
    const resposta = await pedir("/admin/entrega", token, {
      method: "PUT",
      ...comJson(configuracoes),
    });
    if (!resposta.ok) return falhaDoStatus(resposta.status);
    const lido = configuracoesDeEntregaDoAdminSchema.safeParse(await resposta.json());
    return lido.success ? { tipo: "ok", configuracoes: lido.data } : { tipo: "erro" };
  } catch {
    return { tipo: "erro" };
  }
}

export type ResultadoDaSimulacao = { tipo: "ok"; simulacao: SimulacaoDeFrete } | Falha;

/** POST /admin/entrega/simular: distância, frete e área com as configurações salvas; não grava nada. */
export async function simularEntrega(
  token: string,
  pedido: SimularFrete,
): Promise<ResultadoDaSimulacao> {
  try {
    const resposta = await pedir("/admin/entrega/simular", token, {
      method: "POST",
      ...comJson(pedido),
    });
    if (!resposta.ok) return falhaDoStatus(resposta.status);
    const lido = simulacaoDeFreteSchema.safeParse(await resposta.json());
    return lido.success ? { tipo: "ok", simulacao: lido.data } : { tipo: "erro" };
  } catch {
    return { tipo: "erro" };
  }
}
