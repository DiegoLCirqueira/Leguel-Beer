import type { CervejaCard } from "@leguele/shared";
import { tetoDaCerveja, type EstadoDaGeladeira } from "@/lib/geladeira/estado";

export type ItemParaRecomprar = { cervejaId: string; quantidade: number };
export type PlanoDaRecompra = {
  adicionar: { cerveja: CervejaCard; quantidade: number }[];
  /** Itens do pedido que não entram: esgotados, fora do catálogo ou sem espaço sobrando. */
  indisponiveis: number;
  /** Itens que entram com menos do que o pedido tinha (cortados no estoque). */
  reduzidos: number;
};

/**
 * O que a recompra soma à Geladeira: cada item do pedido, com o card de HOJE (preço e estoque do
 * catálogo, nunca os do pedido antigo), cortado no que ainda cabe (estoque menos o que já está lá).
 */
export function planejarRecompra(
  itens: readonly ItemParaRecomprar[],
  cervejasDisponiveis: readonly CervejaCard[],
  geladeira: EstadoDaGeladeira,
): PlanoDaRecompra {
  const adicionar: PlanoDaRecompra["adicionar"] = [];
  let indisponiveis = 0;
  let reduzidos = 0;
  for (const item of itens) {
    const cerveja = cervejasDisponiveis.find((c) => c.id === item.cervejaId);
    const jaNaGeladeira =
      geladeira.itens.find((i) => i.cerveja.id === item.cervejaId)?.quantidade ?? 0;
    const cabe = cerveja ? tetoDaCerveja(cerveja) - jaNaGeladeira : 0;
    const quantidade = Math.min(item.quantidade, cabe);
    if (!cerveja || quantidade < 1) {
      indisponiveis += 1;
      continue;
    }
    if (quantidade < item.quantidade) reduzidos += 1;
    adicionar.push({ cerveja, quantidade });
  }
  return { adicionar, indisponiveis, reduzidos };
}
