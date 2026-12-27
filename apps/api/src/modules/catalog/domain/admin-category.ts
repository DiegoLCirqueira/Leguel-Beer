import type { CriarCategoria, EditarCategoria } from "@leguele/shared";

/** A categoria como o admin a vê, com as contagens de cervejas. */
export interface AdminCategory {
  id: string;
  slug: string;
  name: string;
  order: number;
  /** Ativas e inativas: é o que impede apagar (a cerveja guarda a categoria). */
  beerCount: number;
  activeBeerCount: number;
}

export class CategoryNameTakenError extends Error {
  constructor() {
    super("Já existe uma categoria com este nome.");
    this.name = "CategoryNameTakenError";
  }
}

export class CategoryHasBeersError extends Error {
  constructor(categoryName: string, beerCount: number) {
    super(
      `A categoria ${categoryName} ainda tem ${beerCount} ${beerCount === 1 ? "cerveja" : "cervejas"}. Passe todas para outra categoria antes de apagar.`,
    );
    this.name = "CategoryHasBeersError";
  }
}

/** Porta do cadastro de categorias do admin. O slug nasce do nome e nunca muda. */
export interface AdminCategoryRepository {
  /** Por ordem e, no empate, por nome. */
  list(): Promise<AdminCategory[]>;
  /** Lança `CategoryNameTakenError`. Sem `ordem`, entra depois da última. */
  create(input: CriarCategoria): Promise<AdminCategory>;
  /** Lança `CategoryNameTakenError`; `null` se a categoria não existe. */
  update(id: string, input: EditarCategoria): Promise<AdminCategory | null>;
  /** Lança `CategoryHasBeersError` se houver cervejas; `false` se a categoria não existe. */
  remove(id: string): Promise<boolean>;
}
