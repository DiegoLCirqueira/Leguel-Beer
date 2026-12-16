---
tipo: arquitetura
status: ensaiada
atualizado: 2026-12-16
---

# Restauração do Supabase: passo a passo testável (16/12/2026)

Complementa [[backup-e-restauracao-supabase]] (o plano, as metas e as decisões do Diego). Esta nota é o **roteiro executável**: a parte do schema `public` foi **ensaiada de ponta a ponta num banco local em 16/12**; o que depende de um projeto Supabase novo está marcado como **não ensaiado**. Sem segredo: a conexão vem sempre de variável de ambiente (`$URL_DIRETA`, `$URL_NOVA`), nunca escrita no comando nem em nota.

> [!warning] Dado pessoal
> Os arquivos de dump têm dado pessoal (LGPD). O ensaio abaixo usa **o banco de desenvolvimento local**; o dump de produção fica só em disco local criptografado do Diego, nunca em commit, PR, log, nota ou chat.

## Resultado do ensaio (public, 16/12)

Origem: o banco de desenvolvimento local (74 pedidos, 528 perfis, 210 endereços, 106 movimentos de estoque). Destino: um banco novo, só com `prisma migrate deploy`.

| Verificação | Resultado |
| --- | --- |
| Contagem das 18 tabelas de `public` (menos `_prisma_migrations`) | **iguais** na origem e no destino |
| `prisma migrate status` no destino | "Database schema is up to date" (31 migrations) |
| Dump **sem** `_prisma_migrations` | restaura sem erro, em segundos |
| Dump **com** `_prisma_migrations` | não falha, mas **duplica o histórico** (62 linhas em vez de 31): por isso se exclui |
| Restaurar de novo no mesmo destino | falha em `profiles_pkey`: recomece de um banco novo |
| Migrations semeiam alguma tabela? | **não**: todas as tabelas chegam vazias |

Não ensaiado (precisa de um projeto Supabase novo, decisão do Diego por causa do limite de 2 projetos do Free): restaurar `auth.users` e `auth.identities`, recriar os buckets de fotos, trocar as variáveis na Vercel e o login no site.

## Parte 1: ensaio local (qualquer pessoa, sem tocar em produção)

Pré-requisitos: Docker rodando e o Supabase local de pé (`pnpm db:start`). **Não** rode `db:reset` nem `db:stop`: o ensaio cria e apaga só bancos próprios (`ensaio_*`) no mesmo Postgres.

```bash
# 1. dump só dos dados de public, sem o histórico do Prisma
docker exec -i supabase_db_leguele-beer pg_dump -U postgres -d postgres \
  --data-only --schema=public --exclude-table=public._prisma_migrations --no-owner > public-dados.sql

# 2. banco novo só com as migrations (o schema vem do git, não do dump)
docker exec -i supabase_db_leguele-beer psql -U postgres -c "create database ensaio_destino"
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/ensaio_destino \
DIRECT_URL=postgresql://postgres:postgres@127.0.0.1:54322/ensaio_destino \
  pnpm --filter @leguele/api exec prisma migrate deploy

# 3. restaura os dados
docker exec -i supabase_db_leguele-beer psql -U postgres -d ensaio_destino -v ON_ERROR_STOP=1 < public-dados.sql

# 4. confere: as contagens têm de ser iguais nos dois bancos
for t in addresses beers categories delivery_settings orders order_items profiles stock_movements; do
  for db in postgres ensaio_destino; do
    echo "$db $t $(docker exec -i supabase_db_leguele-beer psql -U postgres -At -d $db -c "select count(*) from public.$t")"
  done
done

# 5. o Prisma enxerga o destino como em dia
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/ensaio_destino \
DIRECT_URL=postgresql://postgres:postgres@127.0.0.1:54322/ensaio_destino \
  pnpm --filter @leguele/api exec prisma migrate status

# 6. limpa o ensaio
docker exec -i supabase_db_leguele-beer psql -U postgres -c "drop database ensaio_destino"
rm public-dados.sql
```

As URLs acima são as de desenvolvimento local (padrão do Supabase CLI, sem valor secreto). **Critério de aprovação do ensaio:** o passo 3 sem erro, o passo 4 com pares iguais e o passo 5 com "up to date". Registre na daily a data e o tempo gasto.

## Parte 2: restauração real (projeto novo)

Ordem e tempo-alvo (RTO de 2 horas, [[backup-e-restauracao-supabase]]):

1. **Liberar vaga e criar o projeto** novo no Supabase (Free: 2 projetos ativos por organização; pausar um é decisão do Diego). Não apagar o antigo.
2. **Migrations:** `prisma migrate deploy` com `DATABASE_URL` e `DIRECT_URL` do projeto novo (em variáveis do terminal, nunca no comando). **Conferir:** `prisma migrate status` diz 31 migrations em dia.
3. **Dados de `public`:** o mesmo dump do passo 1 do ensaio, gerado de produção com a conexão direta: `supabase db dump --db-url "$URL_DIRETA" --data-only --use-copy -s public -x public._prisma_migrations -f public-dados.sql` (flags conferidas no `--help` do CLI do repositório; o `pg_dump` do ensaio é equivalente). Restaurar com `psql "$URL_NOVA" -v ON_ERROR_STOP=1 -f public-dados.sql`. **Conferir:** as contagens de `orders`, `profiles`, `addresses`, `beers` e `stock_movements` batem com as do dump de origem (anote-as na hora do backup).
4. **Usuários (não ensaiado):** `pg_dump "$URL_DIRETA" --data-only --no-owner -t auth.users -t auth.identities -f auth-dados.sql` e restaurar no projeto novo. Só essas duas tabelas: sessões e tokens vencem sozinhos, e `auth.schema_migrations` é do Supabase. **Conferir:** `select count(*) from auth.users` igual ao de produção e o login da conta admin funcionando.
5. **Fotos (não ensaiado):** a migration `photo_storage_policies` recria os buckets `cervejas-envio` e `cervejas`; reenviar as fotos pelo admin ou do backup do bucket (hoje o Storage de produção está vazio).
6. **Variáveis:** na Vercel (`leguele-api` e `leguele-web`) trocar `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL` e `SUPABASE_ANON_KEY`; no Auth do projeto novo, ajustar o Site URL e os redirects; redeploy da `main`.
7. **Smoke test** (o mesmo de [[runbook-de-incidentes]]): `/live` e `/health` da API em 200, entrar com a conta admin, abrir Pedidos e Estoque, uma cotação de frete, a lista do catálogo e um cadastro novo de teste (e-mail de confirmação chegando).
8. Só então, com o Diego, desativar o projeto antigo (apagar é irreversível, item 5 da política).

## Armadilhas já vistas

- **Dump sem `--data-only` não é backup:** gera só o schema, sem nenhuma linha.
- **Não restaure `_prisma_migrations`:** o histórico fica em dobro; o Prisma continua funcionando, mas o estado fica confuso.
- **Restauração não é idempotente:** repetir no mesmo banco falha na chave primária; recomece de um banco novo.
- **Migration antes do código:** o Prisma novo contra um banco sem a migration quebra a cotação do frete ([[ADR-021-merge-vira-deploy-na-vercel]]).

Candidatos a ADR: nenhum.
