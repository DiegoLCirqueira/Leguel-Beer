import type { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import type { NestExpressApplication } from "@nestjs/platform-express";
import helmet from "helmet";
import { CATALOGO_DE_EXEMPLOS } from "./swagger/catalogo-de-exemplos.js";
import { aplicarExemplos } from "./swagger/exemplos.js";
import { completarContratosDeErro } from "./common/swagger/contratos-de-erro.js";
import { requestIdMiddleware } from "./common/http/request-id.middleware.js";

export interface SetupOptions {
  webOrigin: string;
  /** Em produção o Swagger fica desligado e a política de conteúdo (CSP) do helmet, ligada. */
  production?: boolean;
}

/** Configuração global compartilhada entre a API real (main.ts) e os testes HTTP. */
export function setupApp(
  app: INestApplication,
  { webOrigin, production = false }: SetupOptions,
): void {
  (app as NestExpressApplication).disable("x-powered-by");
  // Antes de tudo, inclusive do leitor de corpo do Express (que o Nest registra no `init`): o 400 de
  // JSON quebrado e o 413 já saem com o `x-request-id`. O middleware do módulo raiz roda de novo,
  // com o mesmo id, para o contexto do log seguir a requisição depois que o corpo foi lido.
  app.use(requestIdMiddleware);
  // Em produção, atrás do proxy da Vercel: confia só no primeiro salto (nunca `true`), então o IP
  // contado no limite é o último do X-Forwarded-For, o que a Vercel acrescentou, e não o forjado
  // pelo cliente. Fora de produção não há proxy: o cabeçalho é do cliente e não vale.
  if (production) (app as NestExpressApplication).set("trust proxy", 1);
  // Fora de produção, sem CSP: o Swagger UI em /docs precisa carregar seus scripts.
  app.use(helmet({ contentSecurityPolicy: production ? undefined : false }));
  app.enableCors({ origin: [webOrigin] });
  app.enableShutdownHooks();

  if (production) return;

  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder().setTitle("Leguelé Beer API").setVersion("0.0.0").addBearerAuth().build(),
  );
  aplicarExemplos(document, CATALOGO_DE_EXEMPLOS);
  completarContratosDeErro(document);
  SwaggerModule.setup("docs", app, document, { jsonDocumentUrl: "docs-json" });
}
