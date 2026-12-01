import { z } from "zod";

/**
 * Como o cliente recebe o pedido. "Retirada" é só o rótulo do design: sem local, sem endereço e com
 * frete zero. Pedido sem modo vale entrega.
 */
export const modoDeEntregaSchema = z.enum(["entrega", "retirada"]);

export type ModoDeEntrega = z.infer<typeof modoDeEntregaSchema>;
