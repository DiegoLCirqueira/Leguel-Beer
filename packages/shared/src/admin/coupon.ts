import { z } from "zod";
import { codigoDoCupomSchema } from "../cupom/cupom.js";

const positive = z.int32().positive();
const fields = {
  codigo: codigoDoCupomSchema,
  tipo: z.enum(["percentual", "fixo"]),
  valor: positive,
  validoAte: z.iso
    .date()
    .min(10)
    .refine((date) => !date.startsWith("0000-"), "Data inválida."),
  minimoCentavos: positive.nullable(),
  limiteDeUsos: positive.nullable(),
};

export const createCouponSchema = z
  .strictObject({
    ...fields,
    minimoCentavos: fields.minimoCentavos.optional(),
    limiteDeUsos: fields.limiteDeUsos.optional(),
  })
  .refine((input) => input.tipo !== "percentual" || input.valor <= 90, {
    path: ["valor"],
    message: "O percentual deve ser de 1 a 90.",
  })
  .refine((input) => input.tipo !== "fixo" || (input.minimoCentavos ?? 0) > input.valor, {
    path: ["minimoCentavos"],
    message: "A compra mínima deve superar o desconto fixo.",
  });
export type CreateCoupon = z.infer<typeof createCouponSchema>;

export const adminCouponSchema = z.strictObject({
  ...fields,
  id: z.uuid(),
  ativo: z.boolean(),
  usos: z.int32().nonnegative(),
  situacao: z.enum(["ativo", "desativado", "expirado", "esgotado"]),
});
export type AdminCoupon = z.infer<typeof adminCouponSchema>;
