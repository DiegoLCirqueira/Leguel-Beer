---
tipo: arquitetura
status: ativa
atualizado: 2026-12-16
---

# Checklist de produção: pronto para apresentar (16/12/2026)

Lista para conferir o ambiente de produção antes de mostrar o projeto e depois de cada deploy. Só nomes de variáveis, nunca valores. Detalhes em [[vercel-projetos-e-cron]], [[runbook-de-incidentes]], [[backup-e-restauracao-supabase]] e [[observabilidade-producao]].

Legenda: **[x]** conferido no painel ou por teste em 16/12; **[ ]** conferir na hora. Quem não tiver acesso ao painel (só o Diego e o Orchestrator têm) pede a quem tem.

## 1. Endereços

- [x] Site: `https://leguele-web.vercel.app` (projeto `leguele-web`, raiz `apps/web`).
- [x] API: `https://leguele-api.vercel.app` (projeto `leguele-api`, raiz `apps/api`, Node 22).
- [x] Banco, autenticação e fotos: projeto Supabase `leguele-beer` (plano Free, região `sa-east-1`).
- [x] Repositório `DiegoLCirqueira/Leguel-Beer`; só a `main` gera deploy (`git.deploymentEnabled` nos dois `vercel.json`).
- [ ] **Domínio próprio:** não há; os endereços acima são os `*.vercel.app`. Se um domínio for ligado um dia, mudam juntos `SITE_URL` (site e API), `API_URL` (site) e `WEB_ORIGIN` (API), com redeploy dos dois.

## 2. Variáveis obrigatórias (nomes; valores só no painel)

**`leguele-web`** (Production): `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SITE_URL`, `API_URL`. Conferido no painel em 16/12 (todas só em Production). O site as lê no servidor, nunca em `NEXT_PUBLIC_*`; o `next.config` usa `SUPABASE_URL` no build para montar a CSP.

**`leguele-api`** (Production): `DATABASE_URL`, `WEB_ORIGIN` (uma única origem https, sem curinga), `ADMIN_EMAIL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SITE_URL`, `MAPS_ADAPTER` (`local`) e `CRON_SECRET` (sensível, mínimo de 32 caracteres aleatórios).
- A API recusa subir com `WEB_ORIGIN` ou `SUPABASE_URL` inválidos, de propósito; `/live` falhando logo após um deploy costuma ser isso.
- Opcional: `THROTTLE_LIMIT` (padrão 100 por IP por minuto).
- **Não** devem existir em produção: `ADMIN_SEED_PASSWORD`, `SUPABASE_SERVICE_ROLE_KEY` e `DIRECT_URL` (são do seed e das migrations, rodados de fora, nunca dentro da função).
- [ ] Conferir que os nomes acima existem e que `CRON_SECRET` está marcada como sensível.

## 3. Cron

- [x] `apps/api/vercel.json`: `GET /cron/expirar-pedidos` às `0 7 * * *` (uma vez por dia, o máximo do Hobby). A checagem de validade de 30 minutos acontece no uso; o cron só limpa o que sobrar.
- [x] Sem o segredo a rota responde 401 (o smoke confere).
- [ ] Toda semana, no painel da Vercel (Cron Jobs): última execução com status 200 e `falhas` igual a 0 na resposta.

## 4. Deploys e limite do Hobby

- [x] `ignoreCommand` nos dois projetos (`scripts/vercel-ignore-build.sh web|api`): só constrói se o diff tocar código do projeto; docs, `.github`, testes e o outro app não geram build. Em dúvida (SHA ausente, erro de `git diff`), constrói.
- [x] Limite do Hobby: 100 deploys por dia por conta. Política de merges em lote em [[vercel-projetos-e-cron]]: mirar no máximo 25 merges de código por dia, parar merges não urgentes aos 60 deploys, reservar 15 para hotfix.
- [ ] Antes de apresentar: abrir a lista de deployments dos dois projetos; o último commit de código da `main` está **Ready** e não aparece "rate limited" nem Error.
- [x] A API devolve a versão no ar em `GET /health` (`version` com o SHA curto). **Conferido em 16/12 (Devops):** `{status: ok, database: up, version: 7cd8c50}`, igual ao último deploy da API (Ready). Repetir depois de cada deploy.

## 5. Cabeçalhos de segurança (site)

- [x] Em todas as páginas: `Content-Security-Policy` (`default-src 'self'`, `frame-ancestors 'none'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy` e HSTS; sem `x-powered-by`.
- [ ] Conferir: `curl -sI https://leguele-web.vercel.app/maioridade` mostra todos. Console do navegador sem violação de CSP em home, catálogo, produto, geladeira, criar-conta e `/admin`.

## 6. Banco e migrations

- [x] 31 migrations em `apps/api/prisma/migrations`, todas aplicadas em produção (a última: índices de `orders`, `20261216120000`).
- [ ] Antes de aplicar uma nova: backup conforme [[backup-e-restauracao-supabase]]; migration destrutiva ou irreversível é decisão do Diego. Quem aplica é o Orchestrator, com ordem do Diego.
- [ ] Depois: `prisma migrate status` contra produção não mostra pendência.
- [x] Free tier em 16/12: banco 26,7 MB de 500 MB, saída 0 de 5 GB, armazenamento 0 de 1 GB. O plano Free pausa o projeto após inatividade; conferir no painel que `leguele-beer` está ativo.

## 7. Armazenamento (Storage) e policies

Criados pela migration `20261201140000_photo_storage_policies`:

| Bucket | Público | Limite | Tipo |
| --- | --- | --- | --- |
| `cervejas-envio` | não | 40 KB | `image/webp` |
| `cervejas` | sim (leitura) | 40 KB | `image/webp` |

Policies em `storage.objects` (todas para `authenticated` e só se `app_guard.is_admin()`): grava, lê e apaga em `cervejas-envio`; publica (INSERT) em `cervejas`. Nada de escrita para `anon`.
- [ ] No painel do Supabase (Storage): os dois buckets existem com a visibilidade da tabela e as 4 policies estão ativas.

## 8. Conta admin

- [ ] Existe uma conta admin no Supabase Auth cujo e-mail é o `ADMIN_EMAIL` da API (o papel vem do perfil). Login em `/entrar` abre `/admin` com Resumo, Produtos, Estoque e Pedidos.
- [ ] A senha admin de produção só está com o Diego; ninguém a guarda em nota, commit, log ou PR. Troca de senha ou de e-mail admin é decisão dele.
- [ ] Sem a sessão, `GET /admin/entrega` e `/admin/pedidos` na API respondem 401.

## 9. Depois de cada deploy (smoke)

1. Rodar `~/leguele/scripts/smoke-producao.sh` (só GET, sem segredos): `/live` 200, `/boas-vindas` 200, `/admin/entrega` sem token 401, cron sem segredo 401.
2. `GET /health` da API: `status: ok`, `database: up`, `version` igual ao SHA do deploy.
3. Site: abrir home, catálogo, uma cerveja e a Geladeira; sem erro no console.
4. Se o deploy mexeu em admin ou pedido: entrar como admin e abrir Resumo e Pedidos.
5. Anotar o resultado na daily; se algo falhar, ir para o rollback abaixo.

O smoke não faz login nem cria pedido de propósito: não mexe em dado de produção.

## 10. Rollback

- Deploy ruim (erro de execução, variável ausente, página de erro): no painel da Vercel, no projeto afetado, **Deployments**, escolher o último deploy bom e **Promote to Production** (ou Instant Rollback). Não gera build novo, então também não gasta a cota do Hobby.
- Migration quebrou algo: não desfazer à mão. Voltar o **código** ao deploy anterior e decidir com o Diego; migration destrutiva exige o backup.
- Depois de promover um deploy antigo, a Vercel deixa de atualizar a produção sozinha com a `main` até alguém promover de novo ou fazer novo deploy: lembrar de reverter isso.
- Redeploy no painel refaz o **commit antigo**, não o `main` atual; para publicar o código novo, o gatilho é um merge na `main`.

## 11. Estado de entrega em 16/12 e o que falta (21/12 e 23/12)

O plano completo, com dono e data, está em [[plano-de-encerramento]] (seções 0 e 0.1). Resumo para esta lista:

- [x] **Feito:** índices e migration aplicada (31), cabeçalhos e CSP, `/health` com a versão, limites e ADR-025 (proposto), roteiro de restauração, roteiro de demonstração, auditorias (dependências, índices, LGPD) e README.
- [ ] **Até 21/12 (congelamento):** conferir os itens `[ ]` desta lista no painel (variáveis, buckets e policies, conta admin, cron, deploys Ready, `/health` com a versão igual ao deploy); origem do frete preenchida (Diego); decisão e 1º dump do backup; ADRs 019 e 025 aceitos pelo Diego; texto legal implementado pelo Front; correções da conferência visual; passo do `pnpm audit` no workflow (Diego).
- [ ] **21/12:** revogar o token do GitHub e apagar segredos temporários (seção 3 do plano).
- [ ] **22/12:** produção de ponta a ponta no celular e smoke ([[roteiro-de-demonstracao]], seção 9 acima).
- [ ] **23/12:** entrega (link do site e do repositório). **Depois:** apagar os dados de demonstração ao desligar (ação do Diego).

## 12. Quem faz o quê

| Quem | Faz |
| --- | --- |
| Diego | Plano e custo, credenciais e senha admin, domínio, migration destrutiva, reconectar o repositório na Vercel, criar `audit.yml` e alterar `.github/workflows` |
| Orchestrator | Merge pelas 4 condições da ADR-006, variáveis, redeploy e rollback, aplica migration e backup com ordem do Diego |
| Devops | Smoke e ronda de 30 minutos (smoke, CI da `main`, painel da Vercel só em leitura), conferência de uso (Vercel e Supabase), proposta de CI, esta checklist |
| Back, Front | Código por PR, com revisão cruzada; sem push direto |
| Reviewer | Aprova o commit de cada PR antes do merge |
