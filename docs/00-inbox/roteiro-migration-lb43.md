---
tags: [inbox, producao]
atualizado: 2026-12-29
---

# Roteiro (não executado): migration aditiva do LB-43 em produção

Migration: `20261227120000_beers_ingredients_pairing`
SQL: `ALTER TABLE "beers" ADD COLUMN "ingredients" TEXT, ADD COLUMN "pairing" TEXT;`
Ela está commitada em `37f62888` (branch `feat/api-ingredientes-e-harmonizacao`, aprovada pelo Reviewer). Reconferir o SQL nesse SHA.

Quem aplica: o Devops, por ordem do Orchestrator (o OK do Diego de 27/12 vale só para esta migration, a do LB-43; qualquer outra migration em produção exige novo OK dele) (checklist-producao, seção 6). Credencial: a que ele já tem, só em variável do terminal.

## Ordem obrigatória
**Backup, migration, merge.** O merge na `main` publica a API sozinho, e o código novo lê as colunas: sem elas, as rotas de cerveja quebram. O código antigo ignora colunas a mais, então aplicar antes é seguro.

## 1. Antes
1. Reviewer aprovou o SHA e o CI está verde. PR ainda **não** mergeado.
2. `DATABASE_URL` e `DIRECT_URL` de produção exportadas sem ir para o histórico (`read -rs`).
3. No checkout do SHA aprovado: `pnpm --filter @leguele/api exec prisma migrate status`. Só pode haver **esta** pendente. Qualquer outra: parar.

## 2. Backup (detalhes em docs/04-arquitetura/backup-e-restauracao-supabase.md)
Pasta fora do repositório, em disco criptografado do Diego:
1. `supabase db dump --db-url "$DIRECT_URL" --data-only --use-copy -s public -x public._prisma_migrations -f public-dados.sql`
2. `supabase db dump --db-url "$DIRECT_URL" -f public-schema.sql`
3. `pg_dump "$DIRECT_URL" --data-only --no-owner -t auth.users -t auth.identities -f auth-dados.sql`
4. Fotos do bucket público, se houver.
5. Conferir: há `COPY` de `beers`, `orders`, `profiles`, `addresses`, `delivery_settings`; contagens de `orders` e `profiles` batem com o painel. Se não baterem: parar.

## 3. Aplicar
1. `pnpm --filter @leguele/api exec prisma migrate deploy`
2. `prisma migrate status`: sem pendência.
3. Conferir as duas colunas (nullable) em `beers`.
4. Site e `/health` seguem OK com o código antigo.
5. Só então o merge. Depois: `/health`, catálogo, uma ficha e salvar uma cerveja no admin. Limpar as variáveis do terminal.

## 4. Rollback
- **Problema no código:** "Instant Rollback" na Vercel para o deploy anterior de `leguele-api` (e `leguele-web`, se mudou). As colunas **ficam**.
- **`migrate deploy` falhou:** não mergear. Ver `migrate status` e conferir se as colunas existem. Sem elas: `prisma migrate resolve --rolled-back 20261227120000_beers_ingredients_pairing`, corrigir a causa e repetir. Com elas: parar e avaliar `--applied`.
- **Remover as colunas:** normalmente desnecessário. É destrutivo (apaga textos já digitados), só com ordem do Diego, via migration nova (`DROP COLUMN`), nunca à mão.
- **Dado perdido ou corrompido** (improvável: não altera linhas): restaurar em projeto **novo**, pela seção "Restauração" do doc de backup.

# Passo separado (não executado): migration dos cupons

Esboço: `leguele-d35-abas-ficha/docs/00-inbox/verificacoes-lb23-lb26-cupons.md`. **Ainda não há migration**: reconferir este passo contra o SQL aprovado. Aplicar em PR, backup e `migrate deploy` próprios, **depois do LB-43 concluído**, nunca junto. A spec diz que aplicar em produção é do Diego: pedir ordem própria.

O que muda: tipo `CouponType`, tabela `coupons`, `orders.coupon_code` e `orders.discount_cents` (default 0), **troca de `orders_amounts_check`** e um índice. Não apaga dado.

## Antes
1. Novo backup (seção 2), mesmo que o do LB-43 seja recente.
2. `migrate status`: só a migration dos cupons pendente.
3. Guardar a definição atual, só leitura:
   `SELECT pg_get_constraintdef(oid) FROM pg_constraint WHERE conname = 'orders_amounts_check';`
4. Pedir ao Back que o SQL tenha `BEGIN;` e `COMMIT;`, para nunca sobrar `orders` sem a constraint se algo falhar no meio.
5. A troca bloqueia `orders` enquanto valida as linhas: aplicar em horário sem pedidos.

## Aplicar
1. `pnpm --filter @leguele/api exec prisma migrate deploy` e `migrate status` sem pendência.
2. Conferir que `orders_amounts_check` existe com `discount_cents` (mesma consulta).
3. Ainda com o código antigo: criar um pedido continua possível (entra com desconto 0).
4. Só então o merge; conferir pedido sem cupom e com cupom.

## Rollback
- **Falha no `migrate deploy`:** não mergear; conferir a constraint, a tabela e as colunas antes de `migrate resolve`. Sem a constraint em `orders`: parar e recriá-la com a definição guardada, com ordem do Diego.
- **Problema no código:** voltar o deploy na Vercel e **deixar o banco como está**. Antes, desativar os cupons (`active = false`).
- **Voltar a constraint antiga:** só se `SELECT count(*) FROM orders WHERE discount_cents > 0;` der 0, por migration nova e com ordem do Diego. Havendo pedido com desconto, ela não volta.
- **Remover tabela ou colunas:** destrutivo, só com ordem do Diego.
