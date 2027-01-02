# :sparkles: feat(api): ingredientes e harmonização da cerveja (LB-43)

## O que muda
- `GET /catalogo/:slug` devolve `ingredientes` e `harmonizacao` (`string` ou `null`).
- `POST /admin/cervejas` aceita os dois (até 500 caracteres; sem espaços nas pontas; vazio vira ausente).
- `PUT /admin/cervejas/:id`: **campo ausente mantém o texto gravado**; `null` ou vazio limpa; texto substitui. A tela atual do admin, que ainda não envia os campos, não os apaga.
- Sem seed de conteúdo e sem env-flag. Avaliações fora.

## Ordem obrigatória
1. Reviewer aprova e CI verde.
2. **Migration em produção, ANTES do merge.**
3. Merge.

O build da Vercel não roda migrate. A API nova sem as colunas derruba catálogo, detalhe e admin de cervejas.

## Migration
`20261227120000_beers_ingredients_pairing`: aditiva, duas colunas `TEXT` nulas em `beers` (`ingredients`, `pairing`). Nenhum dado muda; o código antigo as ignora.

## Backup, aplicação e rollback
- **Backup antes:** dump dos dados do schema `public`, como em `docs/04-arquitetura/backup-e-restauracao-supabase.md`.
- **Aplicar:** `prisma migrate deploy`; conferir com `prisma migrate status`.
- **Rollback:** reverter o merge e deixar as colunas (nulas e inofensivas). Apagar colunas é destrutivo e decisão do Diego.

## Verificação local
Integração 532/532, unidade: API 769, shared 502, web 1626. Typecheck, lint (só um aviso antigo na API) e format ok; schema igual às migrations.

Candidatos a ADR: nenhum
