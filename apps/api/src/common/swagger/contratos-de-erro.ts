import type { OpenAPIObject } from "@nestjs/swagger";

type Resposta = { description?: string; content?: Record<string, Record<string, unknown>> };
type Operacao = {
  security?: unknown[];
  requestBody?: unknown;
  parameters?: unknown[];
  responses: Record<string, Resposta>;
};

const ESQUEMA_DE_ERRO = {
  type: "object",
  required: ["code", "message"],
  properties: {
    code: { type: "string" },
    message: { type: "string" },
    details: {
      type: "array",
      items: {
        type: "object",
        properties: { field: { type: "string" }, message: { type: "string" } },
      },
    },
  },
};

/** Exemplo e descrição de cada erro transversal; o corpo é o de `toErrorResponse`. */
const ERROS: Record<string, { description: string; example: Record<string, unknown> }> = {
  "400": {
    description: "Entrada inválida (VALIDATION_ERROR, com os campos em details).",
    example: {
      code: "VALIDATION_ERROR",
      message: "Dados inválidos.",
      details: [{ field: "quantidade", message: "Informe um número inteiro maior que zero." }],
    },
  },
  "401": {
    description: "Sem token, ou token inválido ou expirado.",
    example: { code: "UNAUTHORIZED", message: "Não autenticado." },
  },
  "403": {
    description: "A conta não tem o papel exigido (rotas de admin).",
    example: { code: "FORBIDDEN", message: "Acesso negado." },
  },
  "404": {
    description: "Recurso inexistente, ou de outra conta.",
    example: { code: "NOT_FOUND", message: "Recurso não encontrado." },
  },
  "413": {
    description: "Corpo maior que o limite aceito.",
    example: { code: "PAYLOAD_TOO_LARGE", message: "O conteúdo enviado é grande demais." },
  },
  "429": {
    description: "Limite de requisições excedido (por IP e, nas rotas sensíveis, por conta).",
    example: {
      code: "TOO_MANY_REQUESTS",
      message: "Muitas requisições. Tente novamente em instantes.",
    },
  },
  "500": {
    description: "Erro interno, sem detalhe; o x-request-id da resposta localiza o log.",
    example: { code: "INTERNAL_ERROR", message: "Erro interno. Tente novamente mais tarde." },
  },
};

function aplicar(op: Operacao, status: string): void {
  const padrao = ERROS[status];
  if (!padrao) return;
  const atual = op.responses[status] ?? { description: padrao.description };
  const json = atual.content?.["application/json"] ?? {};
  op.responses[status] = {
    ...atual,
    description: atual.description ?? padrao.description,
    content: {
      ...atual.content,
      "application/json": {
        schema: ESQUEMA_DE_ERRO,
        ...json,
        // O exemplo do erro transversal só entra onde o controller não deu o seu.
        example: json["example"] ?? padrao.example,
      },
    },
  };
}

/**
 * Completa cada operação com os erros que valem para a API inteira (guard global, limite de
 * requisições, leitor de corpo e filtro de exceções), para o contrato do Swagger bater com o
 * README: 400 onde há entrada, 401 com token, 403 em /admin, 404 com id na rota, 413 com corpo,
 * 429 e 500 em todas. Códigos próprios do endpoint (409, 422, 503...) continuam nos controllers.
 */
export function completarContratosDeErro(document: OpenAPIObject): void {
  for (const [caminho, metodos] of Object.entries(document.paths)) {
    for (const op of Object.values(metodos as unknown as Record<string, Operacao>)) {
      const temCorpo = Boolean(op.requestBody);
      const recebeEntrada = temCorpo || (op.parameters?.length ?? 0) > 0;
      const aplicaveis = [
        recebeEntrada && "400",
        (op.security?.length ?? 0) > 0 && "401",
        caminho.startsWith("/admin/") && "403",
        caminho.includes("{") && "404",
        temCorpo && "413",
        "429",
        "500",
      ].filter((status): status is string => typeof status === "string");
      for (const status of aplicaveis) aplicar(op, status);
      // Os que o controller já documentou sem exemplo também ganham o do contrato.
      for (const status of Object.keys(op.responses)) {
        if (status in ERROS && !aplicaveis.includes(status)) aplicar(op, status);
      }
    }
  }
}
