import { z } from "zod";

/** Letra ou número: o nome precisa render um slug (nome só com símbolos não rende). */
const temLetraOuNumero = (nome: string) => /[\p{L}\p{N}]/u.test(nome);

const nomeSchema = z
  .string()
  .trim()
  .min(1)
  .max(40)
  .refine(temLetraOuNumero, { message: "O nome precisa ter letra ou número." });

const ordemSchema = z.int().min(0).max(999);

/** Uma categoria como o admin a vê. `totalDeCervejas` (ativas e inativas) é o que impede apagar. */
export const categoriaDoAdminSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  nome: z.string().min(1),
  ordem: z.int().nonnegative(),
  totalDeCervejas: z.int().nonnegative(),
  cervejasAtivas: z.int().nonnegative(),
});

export type CategoriaDoAdmin = z.infer<typeof categoriaDoAdminSchema>;

export const listaDeCategoriasDoAdminSchema = z.object({
  categorias: z.array(categoriaDoAdminSchema),
});

export type ListaDeCategoriasDoAdmin = z.infer<typeof listaDeCategoriasDoAdminSchema>;

/** O slug nasce do nome (como o da cerveja) e nunca vem no corpo; sem `ordem`, entra depois da última. */
export const criarCategoriaSchema = z.strictObject({
  nome: nomeSchema,
  ordem: ordemSchema.optional(),
});

export type CriarCategoria = z.infer<typeof criarCategoriaSchema>;

/** Só nome e ordem: o slug é estável (o catálogo público filtra por ele). Pelo menos um campo. */
export const editarCategoriaSchema = z
  .strictObject({
    nome: nomeSchema.optional(),
    ordem: ordemSchema.optional(),
  })
  .refine((corpo) => corpo.nome !== undefined || corpo.ordem !== undefined, {
    message: "Informe o nome ou a ordem.",
  });

export type EditarCategoria = z.infer<typeof editarCategoriaSchema>;
