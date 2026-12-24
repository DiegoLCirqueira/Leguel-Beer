# Vercel: projetos e cron diário (LB-8, parcial)

Registro do que foi criado na Vercel (plano Hobby, gratuito) em 26/11/2026 e do estado de produção em 14 e 15/12/2026, por ordem do Diego. Decisão de hospedagem: [[ADR-002-hospedagem-api]]. Esta nota não guarda valores, URLs de banco nem chaves.

## Feito
Em 26/11:
- Projetos criados na conta já vinculada: `leguele-web` e `leguele-api`.
- `CRON_SECRET` cadastrado só no projeto `leguele-api`, ambiente **Production**, como variável **sensível** (valor aleatório de 64 caracteres hexadecimais, gerado na hora; não aparece em nenhum arquivo, log, PR ou nota, e a Vercel não o mostra depois).
- Cron diário declarado em `apps/api/vercel.json`: `GET /cron/expirar-pedidos` às 07:00 UTC (Hobby: no máximo 1 vez por dia, precisão de ±59 min). A Vercel envia `Authorization: Bearer <CRON_SECRET>` sozinha, e o `CronController` (`apps/api/src/modules/order/presentation/cron.controller.ts`) compara com o segredo em tempo constante. Desde 24/12 (`50616fd2`) a cada disparo **autorizado** o cron também faz o **keep-alive do Supabase**: `GET ${SUPABASE_URL}/auth/v1/health` e `GET ${SUPABASE_URL}/rest/v1/` com a chave pública (`SUPABASE_ANON_KEY`), 3 s de prazo cada, em paralelo com a expiração e **sem nunca derrubar o cron**; só o alvo e o status HTTP vão para o log. Que isso evite a pausa do plano Free é uma **hipótese** (o fornecedor não documenta quais chamadas contam) e um projeto já pausado não acorda por aqui ([[2026-12-24]], [[runbook-de-incidentes]]).

Em 14/12:
- **Supabase de produção:** projeto `leguele-beer` criado (plano Free, região sa-east-1), com a Data API desligada. As 28 migrations foram aplicadas; em 15/12 entraram `photo_storage_policies` e `delivery_origin_address`, com autorização do Diego, e a produção passou a ter **29 migrations**. O catálogo foi semeado no mesmo dia (ver abaixo).
- **Vercel↔GitHub:** os projetos `leguele-web` e `leguele-api` estão ligados ao repositório.
- **Variáveis de Production:** cadastradas no ambiente **Production**. Esta nota não lista valores, URLs de banco nem chaves.
- **Variáveis de Preview da `leguele-api`:** criadas só com valores de teste: `WEB_ORIGIN`, `SITE_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY` (fictícia), `MAPS_ADAPTER=local`, `DATABASE_URL` e `ADMIN_EMAIL` (fictícios). Sem `CRON_SECRET`. O Preview nunca aponta para o banco de produção ([[ADR-021-merge-vira-deploy-na-vercel]]).
- **Produção do site** já no ar em https://leguele-web.vercel.app. O PR #487 (`7af7b144`) foi mergeado em 14/12 e a API de produção está no ar em https://leguele-api.vercel.app.
- **Variáveis de endereço (Production, desde 14/12):** `API_URL` no `leguele-web` (`https://leguele-api.vercel.app`) e `WEB_ORIGIN` no `leguele-api` (`https://leguele-web.vercel.app`); `SITE_URL` nos dois.
- **Seed de produção:** rodou em 14/12 com 4 categorias e 16 cervejas, pelo comando explícito do #488 (`08237150`), que só cria o que falta e nunca apaga.
- **Build Command final da `leguele-api` (painel):** `cd ../.. && pnpm turbo run build --filter=@leguele/shared && pnpm --filter @leguele/api exec prisma generate && pnpm --filter @leguele/api build:vercel && mkdir -p apps/api/public && (echo 'User-agent: *'; echo 'Disallow: /') > apps/api/public/robots.txt`. O `prisma generate` é necessário porque `src/generated` não é versionado; o esbuild empacota `api/index.mjs` em `_bundle.mjs`.
- **Validado no preview da API:** `/live` responde 200, `/docs` responde 404 e o cron sem segredo responde 401.
- **Supabase Auth:** Site URL e redirect apontam para o site publicado.

Em 15/12 (noite):
- **Conta admin de produção** criada pelo Diego pelo site, com e-mail confirmado ([[ADR-014-admin-so-com-email-confirmado]]).
- **Deploy de produção da `main` voltou** depois do limite diário da Vercel: web e API OK, `/admin/entrega` no ar. Os previews só da `main` funcionaram.

## Ainda NÃO feito
1. **Origem do frete:** o Diego preenche em `/admin/entrega` (sem ela o frete de produção não cota).
2. **Variáveis de Preview do `leguele-web`:** não existem; por isso os previews do site falham de propósito.
3. **Token temporário do GitHub:** revogar (e apagar os segredos temporários da sessão) quando não houver mais merges.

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

## Previews de branch desligados (15/12/2026)
**Lição:** no plano Hobby o limite é de 100 deployments criados por dia por conta (documentação da Vercel, página Limits). Cada push de branch gerava um preview em cada um dos 2 projetos, e em 15/12 a Vercel passou a recusar deploys com `Deployment rate limited, retry in 24 hours`, inclusive os de produção.

**Regra:** só a `main` faz build. `apps/web/vercel.json` (novo) e `apps/api/vercel.json` declaram `ignoreCommand`: `bash -c 'if [ "$VERCEL_GIT_COMMIT_REF" = "main" ]; then exit 1; else exit 0; fi'`. Pela documentação, saída 0 ignora o build e saída 1 deixa o build seguir; branch diferente de `main` sai com 0.

**Segunda trava (`git.deploymentEnabled`):** os dois `vercel.json` também levam `{"git":{"deploymentEnabled":{"**":false,"main":true}}}`, que a Vercel documenta com glob de branch ([changelog](https://vercel.com/changelog/granular-branch-matching-for-git-configuration-in-vercel-json), [Git configuration](https://vercel.com/docs/project-configuration/git-configuration)) e que impede a criação do deploy das outras branches. A Vercel casa o nome da branch com minimatch, e o `*` não casa `/`: `feat/x`, `fix/x` e `ci/x` escapariam. Por isso a regra geral é `**`, que casa qualquer nome, com ou sem barra. O nome `main` casa as duas regras (`**` e `main`) e a regra `true` vence. O `ignoreCommand` fica como segunda proteção. **Verificado em 15/12 (noite):** a `main` voltou a fazer deploy (web e API) com essa regra, então `main: true` vence o `**: false`.

**Ressalva:** a documentação não diz se um deploy ignorado ainda conta no limite diário; relatos de terceiros dizem que a contagem acontece na criação, antes do `ignoreCommand`. Esta regra poupa build e o ambiente de preview, mas pode não zerar a contagem; confira o painel de uso depois de alguns pushes. Os previews nunca usaram o banco de produção ([[ADR-021-merge-vira-deploy-na-vercel]]); esta regra só reforça isso. Para validar uma branch use o CI do GitHub, não o preview.

**Pular o build quando a mudança não toca o projeto (16/12):** em 16/12 a Vercel recusou os deploys da `main` ("Deployment rate limited", Hobby: 100 por dia) depois de cerca de 30 merges, cada um gerando um deploy do site e um da API. O `ignoreCommand` dos dois `vercel.json` agora chama `scripts/vercel-ignore-build.sh web|api`, que compara o commit com `VERCEL_GIT_PREVIOUS_SHA` (o último deploy **construído** da branch, então uma mudança ignorada entra na conta do próximo diff) e só ignora quando **todo** arquivo alterado é inofensivo para o projeto: `docs/`, `.github/`, `.claude/`, `supabase/`, `scripts/` da raiz, `*.md`, testes (`*.test.*`, `*.spec.*`) e `e2e/`, ou o código do outro app (`apps/api/` não rebuilda o site e `apps/web/` não rebuilda a API). `packages/`, o lockfile, qualquer arquivo da raiz que não esteja na lista e arquivo desconhecido **constroem**; SHA ausente (primeiro deploy), SHA fora do clone, diff vazio ou erro do `git diff` também constroem (na dúvida, constrói). O teste `scripts/vercel-ignore-build.test.sh` roda no CI pelo passo `pnpm arch` (que encadeia `pnpm test:scripts`): o token de push do Orchestrator não tem o escopo `workflow`, então o PR não pôde mexer no `ci.yml`. **Ressalva herdada:** se a Vercel contar o deploy na criação, antes do `ignoreCommand`, o pulo poupa build mas não zera a contagem; conferir no painel de uso depois dos primeiros merges só de docs.

## Como conferir ou girar o segredo
- Ver que existe (sem mostrar o valor): `vercel env ls production` com o projeto `leguele-api` vinculado.
- Girar: `printf %s "$(openssl rand -hex 32)" | vercel env add CRON_SECRET production --sensitive --force` e fazer novo deploy; nunca colar o valor em chat, log, commit, PR ou nota.

## Rollback
- Site: na Vercel, promover o deploy anterior do `leguele-web` (Instant Rollback) ou desligar a ligação com o GitHub; o endereço público sai do ar ao remover o projeto.
- Supabase de produção: o projeto `leguele-beer` pode ser pausado ou apagado; apagar é irreversível (dados e migrations) e é decisão do Diego. Se apagar, voltar o Site URL e o redirect do Auth.
- Variáveis de Production: removê-las com `vercel env rm <NOME> production`, sem nunca mostrar o valor.
- Projetos: `vercel project rm leguele-web` e `vercel project rm leguele-api`.
- Este PR: reverter o commit (só altera esta nota).


## Política de merges em lote e orçamento de deploys (16/12)

Motivo: o Hobby limita a **100 deploys por dia**, e cada merge de código na `main` cria um deploy do site e outro da API (cerca de 50 merges por dia, e em 16/12 o limite estourou com cerca de 30 merges: "Deployment rate limited", nova tentativa em 24 horas). Com o limite estourado, a produção segue no ar com o último deploy bom; só não sobe código novo.

- **Orçamento:** meta de no máximo **25 merges por dia que toquem código**; ao chegar a **60 deploys** no painel Usage da Vercel, parar os merges não urgentes; reservar **15 deploys para hotfix** de produção.
- **Docs, daily e handoff:** **um** PR de docs por dia, no fim do ciclo, nunca um por tarefa. Merge só de docs é ignorado pelo `ignoreCommand` acima (se a Vercel contar a criação do deploy, ele ainda gasta limite; conferir no painel).
- **Código:** PRs aprovados esperam e entram em **lote por tema** (por exemplo, os PRs do admin juntos), em sequência curta depois de todos verdes. Cada push na `main` ainda cria deploy, então o ganho vem de ter menos PRs: juntar PRs pequenos do mesmo tema.
- **Hotfix** de produção fura a fila e usa a reserva.
- **Com "rate limited":** não mergear nada até o aviso liberar; juntar tudo num lote só e mergear depois.
- **Registro:** anotar na daily quantos deploys foram feitos no dia (contador do painel Usage).
