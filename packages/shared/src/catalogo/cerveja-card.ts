import { z } from "zod";

export const cervejaCardSchema = z
  .object({
    id: z.string(),
    slug: z.string(),
    nome: z.string(),
    estilo: z.string(),
    categoria: z.object({ slug: z.string(), nome: z.string(), ordem: z.int() }),
    teorAlcoolico: z.number().nonnegative(),
    ibu: z.int().nonnegative(),
    volumeMl: z.int().positive(),
    precoCentavos: z.int().nonnegative(),
    destaque: z.boolean(),
    quantidadeDisponivel: z.int().nonnegative(),
    esgotada: z.boolean(),
    imagemUrl: z.string().nullable(),
    /** Texto de cadastro que o cartão mostra; nulo ou ausente some a linha (a API sempre envia). */
    descricao: z.string().min(1).nullable().optional(),
    cadastradaEm: z.iso.datetime(),
  })
  .refine((card) => card.esgotada === (card.quantidadeDisponivel === 0), {
    path: ["esgotada"],
    message: "Esgotada deve ser verdadeira só quando a quantidade disponível é 0.",
  });

export type CervejaCard = z.infer<typeof cervejaCardSchema>;
