---
tipo: arquitetura
status: para se houver volume
atualizado: 2026-12-24
tags:
  - banco
  - desempenho
---

# Auditoria de desempenho das consultas (24/12/2026)

Medição das consultas que a API faz no Postgres, com volume grande de dados sintéticos: catálogo, Geladeira, meus pedidos, fila do admin e cotação de frete. Complementa a [[auditoria-de-indices]], que leu o schema e as consultas sem medir.

> [!important] Decisão (24/12): não mexer agora
> **Não há nada a ganhar no volume real do projeto** (portfólio: dezenas a poucas centenas de pedidos). Os dois achados abaixo só aparecem com dezenas de milhares de linhas. Ficam **registrados com a correção proposta, "para se houver volume"**: nenhum código, migration ou índice foi criado, e nada foi aplicado em produção.

## Método

- **Base descartável** (`leguele_perf`, copiada do banco de teste do Supabase local e apagada no fim), com o catálogo do seed (16 cervejas, 4 categorias) e dados gerados em SQL.
- **SQL real:** um script chamou os repositórios do Prisma (`PrismaBeerRepository`, `PrismaAccountFridgeRepository`, `PrismaOrderReader`, `PrismaAdminOrderReader`, `PrismaAddressRepository`, `PrismaDeliverySettingsRepository`) com o log de consultas ligado, para contar as consultas de cada operação e pegar o texto exato.
- **Planos:** `EXPLAIN (ANALYZE, BUFFERS)` do SQL capturado, depois de `ANALYZE`. Postgres do Supabase local, tudo em memória (os tempos são o piso; em rede e disco de produção são maiores, mas a proporção entre as formas se mantém).

## Volumes usados

| Tabela | Linhas |
| --- | --- |
| `profiles` | 20 mil |
| `orders` | 80 mil (status variados, em 120 dias) |
| `order_items` | 160 mil |
| `order_status_history` | 150 mil |
| `fridge_items` | 50 mil (uma Geladeira por cliente) |
| `stock_reservations` | 80 mil, das quais só **15 ativas** (o resto consumido ou vencido, como no uso real) |
| `addresses` | 40 mil |

## Resultado geral: sem N+1 e sem seq scan na leitura de cliente

O número de consultas por operação é **constante**, não cresce com o número de itens:

| Operação | Consultas | Tempo (volume grande) |
| --- | --- | --- |
| Catálogo (lista) | 3 (cervejas, categorias, reservas) | 3,5 ms (com as reservas ativas em 10 mil linhas) |
| Produto por slug | 3 | 1,5 ms |
| Geladeira (itens e cervejas) | 4 | 2,4 ms |
| Meus pedidos (1ª página, 10) | 2 (pedidos e itens em lote) | 0,8 ms |
| Detalhe do pedido | 3 | 1,7 ms |
| Pedidos vencidos da conta | 1 | 0,6 ms |
| Fila do admin, sem filtro e por status | 1 | 0,6 a 0,7 ms |
| Detalhe do pedido no admin | 3 | 1,3 ms |
| Cotação de frete (endereços e configuração) | 2 | 0,9 ms |

Planos que já estão bons: a fila do admin por status usa `Index Only Scan` em `orders_status_created_at_id_idx` (0,08 ms); o resumo do dia, a faixa de `created_at` (0,16 ms); o cron de vencidos, `orders_status_expires_at_idx` (0,18 ms); a Geladeira da conta, `fridges_profile_id_key` e `fridge_items_fridge_id_position_key` (0,12 ms); os endereços, `addresses_profile_id_created_at_idx` (0,08 ms). As listas já usam `select` estreito (a fila do admin não lê nome, telefone nem endereço, por LGPD).

## Achado A: paginação por cursor da fila do admin lê tudo antes do cursor

**Onde:** `PrismaAdminOrderReader.list` (e, igual, `PrismaOrderReader.listOwned`, mas filtrado por conta, com poucas linhas).

**O que acontece:** o cursor é escrito como `created_at < x OR (created_at = x AND id < y)`. O Postgres não usa essa forma como condição do índice `(created_at DESC, id DESC)`: percorre o índice desde o início e descarta cada linha antes do cursor.

| Forma | Página a 60 mil pedidos do fim | Buffers |
| --- | --- | --- |
| Atual (`OR`) | **10,2 ms**, `Rows Removed by Filter: 60001` | 1696 |
| Comparação de linha `(created_at, id) < (x, y)` | **0,08 ms**, `Index Cond` direto | 16 |

O custo cresce linearmente com a profundidade da página (125 vezes na medição). Nas primeiras páginas, que são as que o admin abre, não há diferença.

**Correção proposta (não aplicada):** trocar o `OR` por `WHERE (created_at, id) < ($1, $2)` com o mesmo `ORDER BY created_at DESC, id DESC`. O Prisma não expressa comparação de linha, então seria `$queryRaw` no `PrismaAdminOrderReader.list` (status opcional como filtro extra, com o cast do enum), **mesmo contrato**. Teste: o de paginação com muitas páginas, comparando as duas formas (red → green), e mutação trocando a ordem do desempate.

## Achado B: leitura das reservas ativas faz seq scan

**Onde:** `PrismaBeerRepository.reservedByBeer` (catálogo, produto, Geladeira e criação de pedido): `groupBy beer_id` com `released_at IS NULL`, `consumed_at IS NULL` e `expires_at > agora`.

**O que acontece:** com 80 mil reservas e só 15 ativas, o plano é `Seq Scan` na tabela inteira (`Rows Removed by Filter: 79985`); o índice `(beer_id, expires_at)` não é escolhido porque não separa as ativas das históricas. O custo cresce com o histórico, e é a rota pública mais quente (o catálogo).

| Forma | Plano | Tempo |
| --- | --- | --- |
| Atual | `Seq Scan` em `stock_reservations` | **3,1 ms** |
| Com índice parcial `(beer_id) WHERE released_at IS NULL AND consumed_at IS NULL` | `Bitmap Index Scan` (15 linhas) | **0,12 ms** (25 vezes menos, e não cresce com o histórico) |

**Correção proposta (não aplicada):** migration SQL com
`CREATE INDEX stock_reservations_active_beer_idx ON stock_reservations (beer_id) WHERE released_at IS NULL AND consumed_at IS NULL;`.
Cuidados: o Prisma 7 não declara índice parcial no `schema.prisma`, então a migration é escrita à mão e o `pnpm db:check` (schema sem migration) provavelmente acusa deriva; resolver isso (ou registrar a exceção) antes de mergear. Aplicar em produção é decisão do Orchestrator ou do Diego, com a migration revisada. Outra saída, sem índice: expurgar as reservas liberadas e consumidas antigas (ver "Crescimento de tabelas sem expurgo" na [[auditoria-de-indices]]), que mantém a tabela pequena.

## Quando valeria agir

Só se o volume se aproximar de milhares de reservas históricas (achado B, por causa do catálogo) ou de dezenas de milhares de pedidos com o admin navegando páginas fundas (achado A). Antes disso, o custo de manter SQL cru e uma migration à mão é maior que o ganho.

## Menores, sem ação

- A cotação de frete lista todos os endereços da conta para achar um: o limite de endereços por conta mantém isso em poucas linhas.
- O ajuste da Geladeira que corta as baixas pendentes faz `delete`/`update` por linha, só quando há excesso (raro).

Candidatos a ADR: nenhum.
