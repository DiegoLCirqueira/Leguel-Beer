import type { OpenAPIObject } from "@nestjs/swagger";
import type { ZodType } from "zod";

/** Um exemplo e o schema real (o mesmo do shared) contra o qual o teste o valida. */
export interface ExemploComSchema {
  schema: ZodType;
  exemplo: unknown;
}

export interface ExemploDeOperacao {
  /** Corpo da requisição (POST/PUT). */
  corpo?: ExemploComSchema;
  /** Resposta de sucesso: o status é o do endpoint (200, 201...). */
  resposta?: ExemploComSchema & { status: string };
  /** Exemplo por parâmetro de rota ou de consulta, validado em conjunto pelo `consulta`. */
  parametros?: Record<string, string | number | boolean>;
  /** Valida os `parametros` (consulta) contra o schema; a saída deve repetir a entrada. */
  consulta?: ZodType;
}

/** Chave: "GET /catalogo/{slug}", o método e o caminho como o Swagger os publica. */
export type CatalogoDeExemplos = Record<string, ExemploDeOperacao>;

type Operacao = {
  parameters?: { name: string; example?: unknown }[];
  requestBody?: { content?: Record<string, Record<string, unknown>> };
  responses: Record<string, { content?: Record<string, Record<string, unknown>> }>;
};

/** Põe cada exemplo do catálogo na operação do documento; operação desconhecida é erro. */
export function aplicarExemplos(document: OpenAPIObject, catalogo: CatalogoDeExemplos): void {
  for (const [chave, exemplos] of Object.entries(catalogo)) {
    const [metodo = "", caminho = ""] = chave.split(" ");
    const op = (document.paths[caminho] as Record<string, Operacao> | undefined)?.[
      metodo.toLowerCase()
    ];
    if (!op) throw new Error(`Exemplo para uma operação que não existe no Swagger: ${chave}`);
    if (exemplos.corpo) {
      for (const media of Object.values(op.requestBody?.content ?? {})) {
        media["example"] = exemplos.corpo.exemplo;
      }
    }
    if (exemplos.resposta) {
      const resposta = op.responses[exemplos.resposta.status];
      for (const media of Object.values(resposta?.content ?? {})) {
        media["example"] = exemplos.resposta.exemplo;
      }
    }
    for (const parametro of op.parameters ?? []) {
      const valor = exemplos.parametros?.[parametro.name];
      if (valor !== undefined) parametro.example = valor;
    }
  }
}
