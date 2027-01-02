import { z } from "zod";
import { enderecoRespostaSchema } from "../endereco/resposta.js";
import { pedidoDoClienteSchema } from "../pedido/detalhe.js";
import { perfilResponseSchema } from "./perfil.js";

/** O endereço como o titular o cadastrou; "fora da área" é cálculo do frete, não dado dele. */
const enderecoExportadoSchema = enderecoRespostaSchema.omit({ foraDaArea: true });

/** Versão atual do formato: mudar qualquer campo exige subir este número. */
export const VERSAO_DA_EXPORTACAO = 2;

/**
 * Cópia dos dados da própria conta (LB-23, `GET /me/dados`): conta, endereços, Geladeira e todos os
 * pedidos. Só o que o titular já vê no site; nunca o motivo do cancelamento nem registro interno.
 */
export const exportacaoDeDadosSchema = z.object({
  versao: z.literal(VERSAO_DA_EXPORTACAO),
  geradoEm: z.iso.datetime(),
  conta: perfilResponseSchema,
  enderecos: z.array(enderecoExportadoSchema),
  geladeira: z.object({
    itens: z.array(
      z.object({
        cervejaId: z.string().min(1),
        nome: z.string().min(1),
        quantidade: z.int().positive(),
      }),
    ),
  }),
  pedidos: z.array(pedidoDoClienteSchema),
});

export type ExportacaoDeDados = z.infer<typeof exportacaoDeDadosSchema>;
