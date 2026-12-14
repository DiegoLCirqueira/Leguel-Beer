# Vercel: projetos e cron diário (LB-8, parcial)

Registro do que foi criado na conta Vercel (plano Hobby, gratuito) em 26/11/2026, por ordem do Diego. Sem deploy em produção, sem ligação Vercel↔GitHub e sem projeto Supabase de produção. Decisão de hospedagem: [[ADR-002-hospedagem-api]].

## Feito
- Projetos criados na conta já vinculada: `leguele-web` e `leguele-api` (vazios, sem deploy).
- `CRON_SECRET` cadastrado só no projeto `leguele-api`, ambiente **Production**, como variável **sensível** (valor aleatório de 64 caracteres hexadecimais, gerado na hora; não aparece em nenhum arquivo, log, PR ou nota, e a Vercel não o mostra depois).
- Cron diário declarado em `apps/api/vercel.json`: `GET /cron/expirar-pedidos` às 07:00 UTC (Hobby: no máximo 1 vez por dia, precisão de ±59 min). A Vercel envia `Authorization: Bearer <CRON_SECRET>` sozinha, e o `CronController` (`apps/api/src/modules/order/presentation/cron.controller.ts`) compara com o segredo em tempo constante.

## Ainda NÃO feito (depende do Diego)
1. **Vercel↔GitHub:** conectar os dois projetos ao repositório (acesso dele). Ao conectar, definir o **Root Directory** e o comando de build de cada um: `apps/web` no `leguele-web` e **`apps/api` no `leguele-api`**. Sem o Root Directory `apps/api`, a Vercel não encontra o `apps/api/vercel.json` e o cron não é cadastrado.
2. **Deploy da API:** a entrada serverless (`apps/api/api/index.ts`) e o rewrite de todas as rotas para ela (`apps/api/vercel.json`) já existem; falta o primeiro deploy, que só o Diego aciona. O cron só é cadastrado nesse deploy.
3. **Supabase de produção:** criar o projeto (conta/custo) e então cadastrar `DATABASE_URL` (pooler, porta 6543, `pgbouncer=true`), `DIRECT_URL` e as chaves do site na Vercel, sem `NEXT_PUBLIC_*` para a service role.
4. **`trust proxy`** e demais variáveis (`WEB_ORIGIN`, `SITE_URL`, `API_URL`) junto do primeiro deploy.

## Configuração do `leguele-api` no painel (já feita)
Valores de configuração (não são segredos):

| Campo | Valor |
| --- | --- |
| Root Directory | `apps/api` |
| Framework Preset | Other |
| Install Command | `cd ../.. && pnpm install --frozen-lockfile` |
| Build Command | `cd ../.. && pnpm turbo run build --filter=@leguele/shared` |
| Node.js | 22.x |

Como a função sobe: `apps/api/vercel.json` reescreve `/(.*)` para `/api`, a função `apps/api/api/index.ts` (o Nest é criado uma vez por instância; `/live`, `/health` e `/cron/*` passam por ela). O install roda o `postinstall` da API (`prisma generate`, gera o Prisma Client em `src/generated/prisma`, fora do git) e o build compila o `@leguele/shared` em `dist/`; o bundler da Vercel compila e empacota a função com esses dois. Não há `nest build` no deploy. Validado localmente (`apps/api/test/vercel-entry.test.ts`: a entrada real responde `/live` 200 sem banco e o cron sem segredo 401); o bundle na plataforma só se confirma no primeiro deploy.

### Variáveis de produção do `leguele-api` (só os nomes, sem valores)
`DATABASE_URL`, `WEB_ORIGIN`, `ADMIN_EMAIL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SITE_URL`, `MAPS_ADAPTER` (`local`) e `CRON_SECRET` (sensível). Valores nunca entram em arquivo, log, PR ou nota.

## Como conferir ou girar o segredo
- Ver que existe (sem mostrar o valor): `vercel env ls production` com o projeto `leguele-api` vinculado.
- Girar: `printf %s "$(openssl rand -hex 32)" | vercel env add CRON_SECRET production --sensitive --force` e fazer novo deploy; nunca colar o valor em chat, log, commit, PR ou nota.

## Rollback
`vercel project rm leguele-web` e `vercel project rm leguele-api` (os projetos estão vazios), e reverter este PR (remove `apps/api/vercel.json` e esta nota).
