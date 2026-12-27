import { z } from "zod";
import { boletoSchema, cartaoSchema, pixSchema } from "../pagamento/forma.js";
import { modoDeEntregaSchema } from "./modo.js";
import { numeroDoPedidoSchema } from "./numero.js";
import { statusDoPedidoSchema } from "./status.js";
import { VALIDADE_DO_PEDIDO_MINUTOS } from "./validade.js";

/** Forma de pagamento registrada no pedido: o tipo e, no cartão, as parcelas. */
const pagamentoRegistradoSchema = z.discriminatedUnion("tipo", [
  pixSchema,
  cartaoSchema,
  boletoSchema,
]);

const itemDoPedidoSchema = z.object({
  cervejaId: z.string(),
  nome: z.string(),
  precoCentavos: z.int().nonnegative(),
  quantidade: z.int().positive(),
  /**
   * Apresentação de HOJE da cerveja (não a da compra): o volume em ml e a imagem. Só o detalhe e a
   * leitura do pedido preenchem; o pedido recém-criado e o pedido de cerveja sem imagem trazem nulo
   * ou nada. Nome e preço ficam congelados no pedido.
   */
  volumeMl: z.int().positive().nullish(),
  imagemUrl: z.string().min(1).nullish(),
});

export const pedidoCriadoSchema = z
  .object({
    id: z.string().min(1),
    numero: numeroDoPedidoSchema,
    status: statusDoPedidoSchema,
    criadoEm: z.iso.datetime(),
    validoAte: z.iso.datetime(),
    /** Ausente em pedido antigo: vale entrega. */
    modo: modoDeEntregaSchema.optional(),
    pagamento: pagamentoRegistradoSchema,
    itens: z.array(itemDoPedidoSchema).min(1),
    subtotalCentavos: z.int().nonnegative(),
    freteCentavos: z.int().nonnegative(),
    totalCentavos: z.int().nonnegative(),
  })
  .refine(
    (p) =>
      p.subtotalCentavos === p.itens.reduce((soma, i) => soma + i.precoCentavos * i.quantidade, 0),
    { path: ["subtotalCentavos"], message: "O subtotal deve ser a soma dos itens." },
  )
  .refine((p) => p.totalCentavos === p.subtotalCentavos + p.freteCentavos, {
    path: ["totalCentavos"],
    message: "O total deve ser o subtotal mais o frete.",
  })
  .refine(
    (p) => Date.parse(p.validoAte) - Date.parse(p.criadoEm) === VALIDADE_DO_PEDIDO_MINUTOS * 60_000,
    { path: ["validoAte"], message: "A validade deve ser de 30 minutos desde a criação." },
  );

export type PedidoCriado = z.infer<typeof pedidoCriadoSchema>;
