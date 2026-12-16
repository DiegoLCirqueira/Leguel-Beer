import { z } from "zod";

const MENSAGEM = "Informe o CEP.";
export const MENSAGEM_FORA_DE_ALAGOAS = "Por enquanto só entregamos em Alagoas.";

export const cepSchema = z
  .string(MENSAGEM)
  .regex(/^[\d\s-]*$/, MENSAGEM)
  .transform((valor) => valor.replace(/\D/g, ""))
  .pipe(
    z
      .string()
      // abort: CEP sem 8 dígitos não ganha também o aviso de Alagoas, que só vale para um CEP completo.
      .regex(/^\d{8}$/, { error: MENSAGEM, abort: true })
      .regex(/^57/, MENSAGEM_FORA_DE_ALAGOAS),
  );
