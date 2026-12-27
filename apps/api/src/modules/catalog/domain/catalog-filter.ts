import { isSoldOut, type Beer } from "./beer.js";

/** Intervalo com o limite inferior incluído e o superior excluído. */
export interface Range {
  min: number;
  max: number;
}

export interface CatalogFilters {
  categorySlug?: string;
  abv?: Range;
  ibu?: Range;
  priceCents?: Range;
  onlyAvailable?: boolean;
  /** Texto livre: todas as palavras precisam aparecer no nome, estilo, categoria, descrição ou notas. */
  search?: string;
}

const within = (value: number, range: Range | undefined) =>
  !range || (value >= range.min && value < range.max);

/** Sem acento e em minúsculas, nos dois lados da comparação (sem depender de extensão do Postgres). */
const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

function searchWords(search: string | undefined): string[] {
  return search ? normalize(search).split(/\s+/).filter(Boolean) : [];
}

/** Comparação por texto puro (`includes`): `%`, `_`, `\` e parênteses valem como letras, não como padrão. */
function matchesSearch(beer: Beer, words: readonly string[]): boolean {
  if (words.length === 0) return true;
  const text = normalize(
    [beer.name, beer.style, beer.category.name, beer.description, beer.tastingNotes]
      .filter((part): part is string => part !== null)
      .join(" "),
  );
  return words.every((word) => text.includes(word));
}

export function filterBeers(beers: readonly Beer[], filters: CatalogFilters): Beer[] {
  const words = searchWords(filters.search);
  return beers.filter(
    (beer) =>
      matchesSearch(beer, words) &&
      (!filters.categorySlug || beer.category.slug === filters.categorySlug) &&
      within(beer.abv, filters.abv) &&
      within(beer.ibu, filters.ibu) &&
      within(beer.priceCents, filters.priceCents) &&
      !(filters.onlyAvailable && isSoldOut(beer)),
  );
}
