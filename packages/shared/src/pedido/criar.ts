import { z } from "zod";
import { cupomDigitadoSchema } from "../cupom/cupom.js";
import { formaDePagamentoSchema, type FormaDePagamento } from "../pagamento/forma.js";
import { modoDeEntregaSchema, type ModoDeEntrega } from "./modo.js";

/** O corpo entregue à API: `enderecoId` só existe na entrega. */
export type CriarPedidoRequestSaida = {
  modo: ModoDeEntrega;
  pagamento: FormaDePagamento;
  totalVistoCentavos: number;
  enderecoId?: string;
  cupom?: string | undefined;
};

const enderecoIdSchema = z.string().min(1).max(64);

/**
 * Só o que o cliente decide. Itens, preços e frete vêm da Geladeira da conta, na API; campos extras são
 * descartados. `modo` ausente vale entrega. O endereço só vale na entrega: na retirada o campo é
 * ignorado (nem validado nem guardado); na entrega sem endereço a API responde 422.
 */
export const criarPedidoRequestSchema = z
  .object({
    modo: modoDeEntregaSchema.default("entrega"),
    enderecoId: z.unknown().optional(),
    pagamento: formaDePagamentoSchema,
    /** Total que o cliente viu, sem os juros do cartão. */
    totalVistoCentavos: z.int().positive(),
    /** Só o código; o desconto é calculado pela API. */
    cupom: cupomDigitadoSchema.optional(),
  })
  .transform(({ enderecoId, ...resto }, ctx): CriarPedidoRequestSaida => {
    if (resto.modo === "retirada" || enderecoId === undefined) return resto;
    const valido = enderecoIdSchema.safeParse(enderecoId);
    if (!valido.success) {
      ctx.addIssue({ code: "custom", path: ["enderecoId"], message: "Endereço inválido." });
      return z.NEVER;
    }
    return { ...resto, enderecoId: valido.data };
  });

export type CriarPedidoRequest = z.infer<typeof criarPedidoRequestSchema>;

/** Valor do cabeçalho `Idempotency-Key`. */
export const chaveDeIdempotenciaSchema = z.string().regex(/^[A-Za-z0-9_-]{16,128}$/);
