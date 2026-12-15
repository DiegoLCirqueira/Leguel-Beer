/** Ordem das categorias nos chips do design (home e catálogo); categoria nova vai depois. */
const ORDEM_DOS_CHIPS = ["ipa", "malt", "frutas", "lager"];

const posicao = (slug: string) =>
  ORDEM_DOS_CHIPS.includes(slug) ? ORDEM_DOS_CHIPS.indexOf(slug) : ORDEM_DOS_CHIPS.length;

/** Cópia das categorias na ordem do design: IPA, Malt, Frutas, Lager. */
export function naOrdemDosChips<T extends { slug: string }>(categorias: readonly T[]): T[] {
  return [...categorias].sort((x, y) => posicao(x.slug) - posicao(y.slug));
}

/** Rótulo do chip: o "IPAs" da API vira "IPA", como no design. */
export const rotuloDoChip = (c: { slug: string; nome: string }) =>
  c.slug === "ipa" ? "IPA" : c.nome;
