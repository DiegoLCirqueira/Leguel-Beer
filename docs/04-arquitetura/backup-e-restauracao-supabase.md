---
tipo: arquitetura
status: proposta
atualizado: 2026-12-16
---

# Backup e restauração do Supabase de produção (plano Free)

Plano para o projeto `leguele-beer` (Supabase Free, sa-east-1; [[vercel-projetos-e-cron]]). Esta nota não guarda valores, URLs de conexão, senhas nem chaves: elas ficam só nas variáveis de ambiente e no painel. O que é custo ou conta (plano pago, armazenamento externo) é do Diego ([[ADR-016-ciclo-continuo-da-banda]]).

## O que existe e o que falta

- **No git (já protegido):** schema e as 31 migrations (em 16/12) (`apps/api/prisma`), o seed do catálogo (`db:seed:producao`) e todo o código. Um banco vazio volta ao formato certo com `prisma migrate deploy`.
- **Só no banco (precisa de backup):** contas e perfis (inclusive o papel admin), endereços, Geladeiras salvas, pedidos, movimentos de estoque, ajustes feitos pelo admin no catálogo (preços, fotos, estoque) e as configurações de entrega (origem do frete).
- **Auth:** os usuários vivem no schema `auth` do Supabase; sem dump dele, o perfil existe mas a pessoa não consegue entrar.
- **Storage:** as fotos das cervejas ficam nos buckets (público das fotos, privado dos envios; [[ADR-017-fotos-com-sessao-do-admin]]). Não vão no dump do Postgres.
- **Backup do plano Free:** o Free **não inclui backup diário gerenciado nem restauração para um ponto no tempo** (isso é do plano pago). Confirmar no painel, em Database → Backups, antes de depender disto; e o Free pausa o projeto após um período sem uso, então abrir o painel ou o site de vez em quando evita a pausa.

## Metas (proposta, vetável pelo Diego)

| Meta | Valor | Por quê |
| --- | --- | --- |
| Perda máxima de dados (RPO) | até 7 dias | Projeto de portfólio, poucos pedidos; backup semanal e antes de cada migration. |
| Tempo para voltar (RTO) | até 2 horas | Projeto novo, migrations, restauração dos dados e troca das variáveis. |

## Rotina de backup

1. **Quando:** toda semana e **sempre antes de aplicar migration em produção** (a regra de que a migration vai antes do código já existe; o backup vai antes dela).
2. **Quem:** o Orchestrator, por ordem do Diego, com a credencial de banco que já está nas variáveis dele; ninguém cria nem expõe credencial nova.
3. **O que gerar** (com o Supabase CLI do repositório, passando a conexão direta pela variável de ambiente, nunca escrita no comando salvo no histórico):
   - **dados** do schema `public` (pedidos, perfis, endereços, estoque, configurações): `supabase db dump --db-url "$URL_DIRETA" --data-only --use-copy -s public -x public._prisma_migrations -f public-dados.sql`. **Exclua `_prisma_migrations`:** as migrations da restauração já a preenchem, e restaurá-la duplica o histórico (62 linhas em vez de 31; ensaiado em 16/12). Os comandos exatos e o ensaio estão em [[restauracao-do-supabase-passo-a-passo]]. **Atenção:** sem `--data-only`, o `supabase db dump` gera **só o schema** (sem nenhuma linha), e um backup assim não restaura pedido nem perfil; o `pg_dump --data-only --schema=public` com a mesma conexão é equivalente;
   - estrutura do schema `public`, só como referência para conferir: `supabase db dump --db-url "$URL_DIRETA" -f public-schema.sql` (na restauração a estrutura vem das migrations, não deste arquivo);
   - **dados** do schema `auth`: só `auth.users` e `auth.identities` bastam para as pessoas voltarem a entrar (sessões e tokens vencem sozinhos, e o `auth.schema_migrations` é do próprio Supabase e não se restaura): `pg_dump "$URL_DIRETA" --data-only --no-owner -t auth.users -t auth.identities -f auth-dados.sql`;
   - fotos: baixar o conteúdo do bucket público (ou, se faltar, subir de novo pelo admin: as fotos de origem estão com o Diego). Em 16/12 o Storage de produção está em 0 GB (nenhuma foto enviada ainda), então hoje este passo é vazio; passa a valer quando houver fotos.
4. **Onde guardar:** fora do repositório e fora de qualquer nota, em disco local criptografado do Diego (decisão dele: se quiser cópia na nuvem, é conta/serviço novo, item 4 da política). Os arquivos têm dado pessoal (LGPD, item 7): **nunca** em commit, PR, log, nota ou canal de chat.
5. **Retenção:** manter os 4 últimos semanais e o último de antes de cada migration; apagar o resto com segurança.
6. **Verificar:** o arquivo de dados não está vazio e tem `COPY` (ou `INSERT`) das tabelas esperadas (`orders`, `profiles`, `addresses`, `beers`, `delivery_settings`); um arquivo só com `CREATE TABLE` é o dump de schema e **não serve** como backup. A contagem de linhas de `orders` e `profiles` bate com o painel.

## Restauração (projeto novo, sem tocar no atual)

1. Criar um **projeto Supabase novo** e não apagar o antigo antes de validar o novo. **Antes, conferir o limite:** o plano Free permite **2 projetos ativos por organização**, e em 16/12 a organização mostra **3** projetos; pausar ou liberar um deles no painel (decisão do Diego, sem apagar nada) antes de criar o de restauração, senão a criação é recusada.
2. Aplicar as migrations: `prisma migrate deploy` contra o projeto novo (variáveis de ambiente apontando para ele).
3. Restaurar `auth-dados.sql` e depois `public-dados.sql` com `psql` (usuários primeiro, porque `profiles` aponta para eles). As migrations **não semeiam** nenhuma tabela de dados (ensaio de 16/12: depois do `migrate deploy` todas chegam vazias, menos `_prisma_migrations`), então a restauração `--data-only` entra sem conflito, desde que o dump não leve `_prisma_migrations`. Restaurar duas vezes no mesmo banco falha em `profiles_pkey`: recomece de um projeto novo.
4. Recriar os buckets e as políticas (a migration `photo_storage_policies` já faz) e enviar as fotos de volta.
5. Trocar, nos projetos da Vercel (`leguele-api` e `leguele-web`), as variáveis do banco e do Auth (`DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`) e o **Site URL e redirect do Auth** do projeto novo; redeploy da `main`.
6. Conferir: `/live` e `/health` da API, entrar com a conta admin, abrir Pedidos e Estoque, uma cotação de frete e a lista de cervejas do catálogo.
7. Só então, com o Diego, desativar o projeto antigo (apagar é irreversível: item 5 da política).

## Ensaio de restauração (fazer uma vez, antes de confiar no plano)

Num banco **local** (`pnpm db:start`, nunca no de produção): gerar um dump de um banco de desenvolvimento com pedidos, restaurar num banco vazio com migrations e conferir as contagens e um login. Registrar na daily a data e o tempo gasto; sem ensaio, o plano é só uma intenção.

## Decisões que são do Diego

1. **Plano pago com backup diário e restauração no tempo:** custo mensal; **recomendação:** não agora (projeto de portfólio); revisar se entrar tráfego ou pedido real.
2. **Onde guardar os dumps** (disco local criptografado, ou serviço externo novo): **recomendação:** disco local.
3. **Cadência:** semanal e antes de migration (acima) ou mais curta.

## Candidatos a ADR

Nenhum: é rotina operacional, reversível, sem trade-off difícil de desfazer.
