# Vercel: projetos e cron diário (LB-8, parcial)

Registro do que foi criado na Vercel (plano Hobby, gratuito) em 26/11/2026 e do estado de produção em 14/12/2026, por ordem do Diego. Decisão de hospedagem: [[ADR-002-hospedagem-api]]. Esta nota não guarda valores, URLs de banco nem chaves.

## Feito
Em 26/11:
- Projetos criados na conta já vinculada: `leguele-web` e `leguele-api`.
- `CRON_SECRET` cadastrado só no projeto `leguele-api`, ambiente **Production**, como variável **sensível** (valor aleatório de 64 caracteres hexadecimais, gerado na hora; não aparece em nenhum arquivo, log, PR ou nota, e a Vercel não o mostra depois).
- Cron diário declarado em `apps/api/vercel.json`: `GET /cron/expirar-pedidos` às 07:00 UTC (Hobby: no máximo 1 vez por dia, precisão de ±59 min). A Vercel envia `Authorization: Bearer <CRON_SECRET>` sozinha, e o `CronController` (`apps/api/src/modules/order/presentation/cron.controller.ts`) compara com o segredo em tempo constante.

Em 14/12:
- **Supabase de produção:** projeto `leguele-beer` criado (plano Free, região sa-east-1), com a Data API desligada. As 29 migrations foram aplicadas. O catálogo ainda **não** foi semeado.
- **Vercel↔GitHub:** os projetos `leguele-web` e `leguele-api` estão ligados ao repositório.
- **Variáveis de Production:** cadastradas no ambiente **Production**. Esta nota não lista valores, URLs de banco nem chaves.
- **Variáveis de Preview da `leguele-api`:** criadas só com valores de teste: `WEB_ORIGIN`, `SITE_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY` (fictícia), `MAPS_ADAPTER=local`, `DATABASE_URL` e `ADMIN_EMAIL` (fictícios). Sem `CRON_SECRET`. O Preview nunca aponta para o banco de produção ([[ADR-021]]).
- **Produção do site** já no ar em https://leguele-web.vercel.app. A API entra em produção quando o PR #487 for mergeado.
- **Build Command final da `leguele-api` (painel):** `cd ../.. && pnpm turbo run build --filter=@leguele/shared && pnpm --filter @leguele/api exec prisma generate && pnpm --filter @leguele/api build:vercel && mkdir -p apps/api/public && (echo 'User-agent: *'; echo 'Disallow: /') > apps/api/public/robots.txt`. O `prisma generate` é necessário porque `src/generated` não é versionado; o esbuild empacota `api/index.mjs` em `_bundle.mjs`.
- **Validado no preview da API:** `/live` responde 200, `/docs` responde 404 e o cron sem segredo responde 401.
- **Supabase Auth:** Site URL e redirect apontam para o site publicado.

## Ainda NÃO feito
1. **Primeiro deploy da API:** a rota da função está feita no PR #487 (rewrite `/(.*)` para `/api`, com a entrada serverless do ADR-002), aguardando merge e o primeiro deploy de produção pela `main`. Conferir o Root Directory `apps/api` no `leguele-api`; sem ele a Vercel não encontra o `apps/api/vercel.json` e o cron não é cadastrado. O `vercel.json` só passa a valer nesse primeiro deploy.
2. **API_URL e WEB_ORIGIN:** definir (Production) quando a API tiver endereço, junto do `trust proxy`. Até lá o site publicado não consegue criar perfil nem pedidos.
3. **Seed de produção:** semear o catálogo no Supabase de produção (catálogo e preços são decisão do Diego; o seed de desenvolvimento não vale para produção).
4. **Verificação do Diego e merge dos PRs:** o Diego verifica o site publicado; só depois os PRs pendentes são mergeados, pela regra de [[ADR-006-merge-por-agentes]].

## Configuração do `leguele-api` no painel (já feita)
Valores de configuração (não são segredos):

| Campo | Valor |
| --- | --- |
| Root Directory | `apps/api` |
| Framework Preset | Other |
| Install Command | `cd ../.. && pnpm install --frozen-lockfile` |
| Build Command | `cd ../.. && pnpm turbo run build --filter=@leguele/shared && pnpm --filter @leguele/api build:vercel && mkdir -p apps/api/public && printf 'User-agent: *\nDisallow: /\n' > apps/api/public/robots.txt` (o trecho `public/robots.txt` só existe porque o framework Other exige uma pasta de saída) |
| Node.js | 22.x |

Como a função sobe: `apps/api/vercel.json` reescreve `/(.*)` para `/api`. A função é `apps/api/api/index.mjs` (versionado, só reexporta o bundle: a Vercel detecta as funções de `api/` antes do build, então o arquivo precisa existir no checkout) e o bundle único é `apps/api/api/_bundle.mjs` (fora do git; o `_` evita que vire função), gerado no build por `pnpm --filter @leguele/api build:vercel` (`scripts/build-vercel.mjs`: esbuild + SWC para os metadados de decorators, a partir de `src/serverless/vercel-entry.ts`). Empacotar tudo é obrigatório: o `@nestjs/common` 12 é só ESM e o `@nestjs/throttler` é CJS, e com `node_modules` solto a função falhava com `ERR_REQUIRE_ESM` (preview de 14/12). O Prisma Client (`prisma generate` no `postinstall`) e o `@leguele/shared` (`dist/`) entram no bundle. Validado em Node puro (`apps/api/test/vercel-bundle.test.ts`: `/live` 200 sem banco, cron sem segredo 401, produção).

### Variáveis de produção do `leguele-api` (só os nomes, sem valores)
`DATABASE_URL`, `WEB_ORIGIN`, `ADMIN_EMAIL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SITE_URL`, `MAPS_ADAPTER` (`local`) e `CRON_SECRET` (sensível). Valores nunca entram em arquivo, log, PR ou nota.

## Como conferir ou girar o segredo
- Ver que existe (sem mostrar o valor): `vercel env ls production` com o projeto `leguele-api` vinculado.
- Girar: `printf %s "$(openssl rand -hex 32)" | vercel env add CRON_SECRET production --sensitive --force` e fazer novo deploy; nunca colar o valor em chat, log, commit, PR ou nota.

## Rollback
- Site: na Vercel, promover o deploy anterior do `leguele-web` (Instant Rollback) ou desligar a ligação com o GitHub; o endereço público sai do ar ao remover o projeto.
- Supabase de produção: o projeto `leguele-beer` pode ser pausado ou apagado; apagar é irreversível (dados e migrations) e é decisão do Diego. Se apagar, voltar o Site URL e o redirect do Auth.
- Variáveis de Production: removê-las com `vercel env rm <NOME> production`, sem nunca mostrar o valor.
- Projetos: `vercel project rm leguele-web` e `vercel project rm leguele-api`.
- Este PR: reverter o commit (só altera esta nota).
