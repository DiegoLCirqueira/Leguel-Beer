---
tipo: arquitetura
status: pronto
atualizado: 2026-12-16
tags:
  - banco
  - desempenho
---

# Auditoria de índices do Prisma (16/12/2026)

Revisão do `apps/api/prisma/schema.prisma` (31 migrations) contra as consultas que a API faz de fato. **Conclusão: nenhuma migration é necessária agora.** O que foi lido e o que ficou como possível melhoria estão abaixo; nada foi aplicado.

## Como foi feito

- Cada `findMany`, `count`, `groupBy` e `aggregate` do código de produção (`apps/api/src/modules/**/infrastructure`) foi lido com o seu `where` e `orderBy` e comparado com os `@@index` e `@@unique`.
- No banco de desenvolvimento (somente leitura): nenhuma chave estrangeira sem índice que comece pela coluna dela (consulta em `pg_constraint` contra `pg_index`).
- O banco de desenvolvimento tem poucas linhas (maior tabela: ~590 perfis), então `EXPLAIN` ali só mostra leitura sequencial e não prova nada; a análise é pelo formato da consulta.

## Consulta por consulta

| Consulta (onde) | Filtro e ordem | Índice que a atende | Veredito |
| --- | --- | --- | --- |
| Endereços da conta (`prisma-address-repository`) | `profileId`, ordem `createdAt, id` | `@@index([profileId, createdAt])` | Ok: poucos endereços por conta; o `id` do desempate é ordenado em memória |
| Conta e perfil | `id` e `email` | chave primária e `@unique` | Ok |
| Histórico de estoque (`prisma-stock-repository`) | `beerId`, ordem `createdAt desc, id desc`, cursor | `@@index([beerId, createdAt desc])` | Ok; ver "Possível melhoria 1" |
| Reservas por cerveja (`reservedByBeer`, criação de pedido) | `beerId in`, `releasedAt` e `consumedAt` nulos, `expiresAt > agora` | `@@index([beerId, expiresAt])` | Ok: o intervalo de `expiresAt` já descarta as vencidas |
| Fila de pedidos do admin e varredura do cron | `status`, `expiresAt`, `createdAt, id` | os 4 índices de `orders` (inclui a migration `20261216120000`) | Ok |
| Pedidos da conta | `profileId`, `createdAt desc` | `@@index([profileId, createdAt desc])` | Ok |
| Itens, histórico e baixas pendentes de um pedido | `orderId` | `@@unique([orderId, beerId])` e `@@index([orderId, createdAt])` | Ok |
| Baixas pendentes da Geladeira por conta | junção por `orders.profileId` | índice de pedidos por conta e `@@unique([orderId, beerId])` | Ok |
| Catálogo público | `active`, `featured`, `take 100` | `@@index([active, featured])` | Ok |
| Busca do admin por nome | `name contains` (insensível) | nenhum (leitura sequencial) | Aceitável: ~16 cervejas; um índice `pg_trgm` só valeria com milhares |
| Limpeza de caminhos de foto vencidos | `expiresAt <` | nenhum | Aceitável: a tabela é limpa a cada emissão e fica com poucas linhas |
| Chaves de idempotência | `profileId, key` e `expiresAt` | `@@unique([profileId, key])` e `@@index([expiresAt])` | Ok |

## Possíveis melhorias (não aplicadas, sem urgência)

1. **Histórico de estoque com desempate:** `@@index([beerId, createdAt desc, id desc])` substituiria o atual e deixaria a paginação por cursor sem ordenação extra. O ganho só aparece com dezenas de milhares de movimentos por cerveja; hoje há ~110 no total. Migration aditiva (criar o novo, depois remover o antigo) e barata, se um dia for preciso.
2. **Crescimento de tabelas sem expurgo:** `idempotency_keys` (uma linha por pedido, só apagada quando a chave é reutilizada) e `stock_reservations` (liberadas e consumidas ficam). Não é problema de índice, e sim de volume; vale um expurgo no cron só se o número de pedidos passar de dezenas de milhares.

Aplicar qualquer migration em produção continua sendo decisão do Diego ([[backup-e-restauracao-supabase]] antes de aplicar).

Candidatos a ADR: nenhum.
