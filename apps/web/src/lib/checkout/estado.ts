export const CHAVE_DO_CHECKOUT = "lb:checkout";
const EVENTO_DO_CHECKOUT = "lb:checkout-mudou";

/** Para `useSyncExternalStore`: o texto guardado (estável entre leituras) e o aviso de que mudou. */
export const estadoDoCheckoutBruto = () => {
  try {
    return sessionStorage.getItem(CHAVE_DO_CHECKOUT);
  } catch {
    return null;
  }
};
export const assinarEstadoDoCheckout = (aviso: () => void) => {
  window.addEventListener(EVENTO_DO_CHECKOUT, aviso);
  return () => window.removeEventListener(EVENTO_DO_CHECKOUT, aviso);
};

export type ModoDoCheckout = "entrega" | "retirada";
export type FormaDoCheckout = "cartao" | "pix" | "boleto";

/** Só a escolha: o cartão (campos e parcelas) nunca é guardado aqui. */
export type EstadoDoCheckout = {
  modo?: ModoDoCheckout;
  enderecoId?: string;
  pagamento?: { tipo: FormaDoCheckout };
  /** Código aplicado; o desconto nunca é guardado: a API o recalcula. */
  cupom?: string;
};

const MODOS: readonly string[] = ["entrega", "retirada"];
const FORMAS: readonly string[] = ["cartao", "pix", "boleto"];

/** Lê da aba (sessionStorage); vazio ou inválido vira estado vazio. Nunca lança. */
export function lerEstadoDoCheckout(): EstadoDoCheckout {
  try {
    const bruto = sessionStorage.getItem(CHAVE_DO_CHECKOUT);
    if (!bruto) return {};
    const lido: unknown = JSON.parse(bruto);
    if (typeof lido !== "object" || lido === null) return {};
    const { modo, enderecoId, pagamento, cupom } = lido as Record<string, unknown>;
    if (enderecoId !== undefined && (typeof enderecoId !== "string" || enderecoId === "")) {
      return {};
    }
    if (modo !== undefined && !MODOS.includes(modo as string)) return {};
    const tipo = (pagamento as { tipo?: unknown } | undefined)?.tipo;
    if (pagamento !== undefined && !FORMAS.includes(tipo as string)) return {};
    return {
      ...(modo ? { modo: modo as ModoDoCheckout } : {}),
      ...(enderecoId ? { enderecoId } : {}),
      ...(pagamento ? { pagamento: { tipo: tipo as FormaDoCheckout } } : {}),
      ...(typeof cupom === "string" && cupom ? { cupom } : {}),
    };
  } catch {
    return {};
  }
}

/** Grava só os campos conhecidos (qualquer outro, como dado de cartão, é descartado). Nunca lança. */
export function gravarEstadoDoCheckout(estado: EstadoDoCheckout): void {
  try {
    const limpo: EstadoDoCheckout = {
      ...(estado.modo ? { modo: estado.modo } : {}),
      ...(estado.enderecoId ? { enderecoId: estado.enderecoId } : {}),
      ...(estado.pagamento ? { pagamento: { tipo: estado.pagamento.tipo } } : {}),
      ...(estado.cupom ? { cupom: estado.cupom } : {}),
    };
    sessionStorage.setItem(CHAVE_DO_CHECKOUT, JSON.stringify(limpo));
    window.dispatchEvent(new Event(EVENTO_DO_CHECKOUT));
  } catch {
    // Aba sem armazenamento: o checkout segue, só não lembra ao recarregar.
  }
}
