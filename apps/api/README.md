# API (`@leguele/api`)

NestJS na porta 3333. Swagger em http://localhost:3333/docs (desligado em produção). Spec: `docs/02-features/api-base.md`. Para rodar o projeto inteiro em 5 passos, veja o [README da raiz](../../README.md); este arquivo detalha a API, o banco e o deploy.

## Banco local (Supabase CLI + Docker)

1. Docker rodando. Copie `apps/api/.env.example` para `apps/api/.env` e preencha (no local, `DATABASE_URL` e `DIRECT_URL` apontam para `postgresql://postgres:postgres@127.0.0.1:54322/postgres`; `WEB_ORIGIN` é `http://localhost:3000`).
2. Antes do primeiro `pnpm db:start`, gere a chave de assinatura do Supabase Auth local com `pnpm db:signing-key` (cria `supabase/signing_keys.json`, ES256, fora do git). Com ela o Auth assina os tokens com chave assimétrica e a API valida só com a chave pública do JWKS (`SUPABASE_URL`/auth/v1/.well-known/jwks.json); tokens HS256 são recusados. **Quem já roda o Supabase local precisa rodar `pnpm db:signing-key` e depois `pnpm db:stop` e `pnpm db:start`:** sem a chave nova o Auth continua assinando com o segredo compartilhado (HS256) e a API recusa todos os tokens com 401. O `SUPABASE_URL` do `apps/api/.env` também é obrigatório para a API subir e, no local, tem de ser exatamente `http://127.0.0.1:54321`, não `localhost`: o `iss` do token é comparado ao pé da letra com `SUPABASE_URL/auth/v1`, e com `localhost` a API responde 401 a tudo. O papel do `DATABASE_URL` também lê `auth.users` (só `id` e `email_confirmed_at`), para conferir o e-mail confirmado antes de conceder admin.
3. `pnpm db:start` sobe o Supabase local (projeto `leguele-beer`; containers `supabase_*_leguele-beer`). `pnpm db:stop` para.
4. `pnpm db:migrate` cria e aplica migrations em desenvolvimento; `pnpm db:reset` recria o banco (migrations + seed); `pnpm db:seed` roda só o seed. O `db:reset` foi validado em 2026-10-29, com autorização do Diego (o Prisma bloqueia `migrate reset` rodado por agente sem consentimento explícito).
5. `pnpm db:check` aplica as migrations e falha se o schema tiver mudanças sem migration (roda no CI).
6. **Deploy: as migrations vêm antes do código** (`docs/03-decisoes/ADR-021-merge-vira-deploy-na-vercel.md`). Em especial, `20261128130000_stock_movements` precisa estar aplicada antes do deploy que traz o "Confirmar pagamento" gravando em `stock_movements`: sem ela, toda confirmação falha com 500. A `20261128140000_stock_movements_backfill` preenche o "Saldo inicial" das cervejas existentes e é segura de rodar mais de uma vez. A `20261128150000_stock_movements_reconcile` completa quem já tinha movimentos parciais (abertura = estoque − soma dos movimentos). **Migre fora do horário de uso** e **confira a soma depois**: `SELECT b.slug, b.stock, COALESCE(SUM(m.quantity), 0) FROM beers b LEFT JOIN stock_movements m ON m.beer_id = b.id GROUP BY b.id HAVING b.stock <> COALESCE(SUM(m.quantity), 0);` deve voltar vazio. Se aparecer alguma cerveja, os movimentos somam **mais** que o estoque (a migration só completa diferença positiva e não inventa saída). **Um ajuste na tela de Estoque não fecha essa diferença**: ele muda o estoque e o movimento pela mesma variação, então `SUM(quantity) − stock` fica igual. O movimento nunca é apagado nem editado (é o histórico). Ou se aceita a diferença como histórica e anotada, ou, **depois de achar a causa** (movimento duplicado ou estoque mexido fora do sistema), roda-se este **PROCEDIMENTO MANUAL** numa transação, conferindo a consulta antes e depois e **sem tocar em `beers.stock`**:
7. **Fotos das cervejas: os buckets vêm antes do deploy** (`docs/03-decisoes/ADR-017-fotos-com-sessao-do-admin.md`). Aplique a migration `20261201140000_photo_storage_policies` (cria os buckets `cervejas-envio`, privado, e `cervejas`, público, os dois só com WebP de até 40 KB, e as políticas que só deixam o admin gravar, ler e apagar o envio) e configure `SUPABASE_URL` e `SUPABASE_ANON_KEY` (só a chave pública) na API: sem os dois, o envio de foto responde 503. A foto antiga no bucket público e um envio que nunca foi publicado ficam no armazenamento (limpeza fora do MVP); a tabela de caminhos é podada a cada emissão (vencidos há mais de um dia). **Depois de migrar, confira** `SELECT id, public, file_size_limit FROM storage.buckets WHERE id IN ('cervejas', 'cervejas-envio');` (`cervejas` público, `cervejas-envio` privado, os dois com 40960) e `SELECT policyname, cmd FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname LIKE 'admin %';` (as 4 políticas: gravar, ler e apagar no envio; publicar nas fotos).

```sql
-- PROCEDIMENTO MANUAL: troque <ID_DA_CERVEJA> pelo id da cerveja que a conferência acusou.
BEGIN;
-- Trava a cerveja antes de ler a soma: uma venda entre a leitura e o COMMIT reabriria a diferença.
SELECT id FROM beers WHERE id = '<ID_DA_CERVEJA>' FOR UPDATE;
INSERT INTO stock_movements (id, beer_id, type, quantity, reason, balance_after)
SELECT gen_random_uuid(), b.id, 'CORRECTION', b.stock - COALESCE(SUM(m.quantity), 0),
  'Reconciliação', b.stock
FROM beers b LEFT JOIN stock_movements m ON m.beer_id = b.id
WHERE b.id = '<ID_DA_CERVEJA>'
GROUP BY b.id
HAVING b.stock <> COALESCE(SUM(m.quantity), 0);
-- Rode a consulta de conferência de novo: não deve acusar a cerveja. Então COMMIT; senão ROLLBACK.
```

A Data API (PostgREST) do Supabase fica desligada (`[api] enabled = false` em `supabase/config.toml`); o banco é acessado só pela API.

### Seed de produção (explícito)

`db:seed` e o `seedCatalog` recusam banco não local (e o `seedCatalog` apaga cervejas fora do seed); **não os use em produção**. Para popular o catálogo de produção há um comando próprio, `pnpm --filter @leguele/api db:seed:producao`:

- Exige `CONFIRMO_SEED_PRODUCAO=sim` e `DATABASE_URL` de host do pooler do Supabase (`*.pooler.supabase.com`); host local ou outro é recusado. Ele não lê o `.env`: passe as duas variáveis na linha do comando (`CONFIRMO_SEED_PRODUCAO=sim DATABASE_URL=... pnpm --filter @leguele/api db:seed:producao`).
- Só **cria o que falta** (4 categorias, 16 cervejas de `SEED_CATEGORIES` e a configuração de entrega); cada cerveja nova com estoque ganha o movimento "Saldo inicial", mantendo `estoque = soma dos movimentos`. O que já existe (estoque, preço, ativo, textos) **não é alterado**, então é seguro rodar de novo depois que o admin mexeu. **Nunca apaga** e não toca em admin nem em contas.
- Imprime só contagens, nunca a URL. A origem da entrega é a fictícia em Jaraguá: ajuste pelo admin antes de vender.

### Banco de teste

Os testes de integração (`*.integration.test.ts`) usam o banco `leguele_test`, separado do de desenvolvimento, no mesmo Postgres. O `test/global-setup.ts` cria o banco se faltar e aplica as migrations. Ajuste com `TEST_DATABASE_URL`; o nome do banco deve terminar em `_test`. `pnpm test` roda só a unidade (sem Docker); `pnpm test:integration` roda a integração; `pnpm test:coverage` mede as linhas de `domain` e `application` (mínimo de 80%, o CI falha abaixo). O setup recusa um `TEST_DATABASE_URL` igual ao `DATABASE_URL` e, com o banco parado, falha dizendo como subi-lo (`pnpm db:start`). Entre os testes, `resetDatabase` (`src/common/testing/database.ts`) esvazia as tabelas; `createTestTokens` (`src/common/testing/tokens.ts`) gera os JWT de teste e o JWKS falso para os guards.

**Exceção: as políticas das fotos.** `photo-storage-policies.integration.test.ts` precisa do esquema `storage` e dos papéis do Supabase, que só existem no banco `postgres` (o de desenvolvimento): não dá para usar um banco `_test`. Ela roda numa transação que nunca é confirmada (nada fica gravado) e com `lock_timeout` de 3 s, e só roda **no CI** ou com `TEST_STORAGE_DATABASE_URL` explícita (fora disso falha, dizendo o valor a usar; no Docker, `host.docker.internal` no lugar de `127.0.0.1`).

### Banco de teste por agente

Vários agentes e o `pnpm dev` dividem o **mesmo Postgres local** (porta 54322). Se todos usassem o banco `leguele_test`, o `resetDatabase` de uma suíte zeraria os dados da outra (o `carga-leve`, por exemplo, deu falhas com outra suíte rodando ao mesmo tempo e passou limpo com o ambiente quieto). Por isso **cada agente usa o seu banco de teste**, `leguele_<agente>_test` (ex.: `leguele_back_test`, `leguele_devops_test`, `leguele_front_test`, `leguele_reviewer_test`):

- **Como:** `~/leguele/scripts/teste-integracao.sh <agente> [argumentos do vitest]`, rodado dentro do worktree (script local do Mac do Devops, fora do git; `<agente> --mostra` só imprime o nome do banco). O equivalente à mão é `TEST_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/leguele_<agente>_test pnpm --filter @leguele/api test:integration` (dentro do docker, o host é `host.docker.internal`). Não precisa mudar código nem schema: `test/test-database-url.ts` já lê a variável.
- **O nome importa:** o guarda (`test/database-guard.ts`) exige que o banco **termine em `_test`** e que não seja o do `DATABASE_URL`; `leguele_test_<agente>` é recusado, `leguele_<agente>_test` passa.
- **Primeira execução de cada banco:** o `global-setup` cria o banco e aplica as migrations (cerca de 1 minuto); as seguintes reaproveitam. Se aparecer `source database "template1" is being accessed by other users` (dois agentes criando banco ao mesmo tempo), **é só rodar de novo**.
- **Worktree novo:** depois do `pnpm install`, rode **antes** `pnpm --filter @leguele/shared build` (gera o `dist` do `@leguele/shared`); sem isso a suíte falha com `Failed to resolve entry for package "@leguele/shared"`.
- **Custo:** cada banco ocupa uns 13 MB, e cada suíte usa um pool de 3 conexões, então cabem folgadamente 5 ou 6 agentes no limite de 100 conexões do Postgres local. Apagar os bancos que sobrarem (`DROP DATABASE`) é decisão do Orchestrator, ao encerrar.
- **CI:** não muda; o service container tem o seu próprio `leguele_test`.
- **Validado em 27/12** com o `carga-leve` em `leguele_devopsa_test` e `leguele_devopsb_test` **ao mesmo tempo**: 2 de 2 testes em cada, em duas rodadas.
- **Fora do isolamento por agente:** `photo-storage-policies.integration.test.ts` precisa do esquema `storage` do Supabase (banco `postgres`), então não usa banco `_test`: ver a exceção acima (transação desfeita, `lock_timeout` de 3 s e só roda no CI ou com `TEST_STORAGE_DATABASE_URL`). O `seed-admin.integration.test.ts` passou a usar o banco do agente (`DATABASE_URL` da config de integração).

Nota sobre a ADR-007 (banco de teste separado): a ADR está aceita e não é editada; esta seção a complementa com a regra de um banco por agente.

## Contrato de erro

Esta seção é o **único** lugar com a lista dos códigos; o Swagger (`/docs`) repete o formato de cada erro com exemplo em todo endpoint, e o teste `common/errors/codigos-de-erro.test.ts` falha se a API devolver um código que não esteja aqui ou se um código do `@leguele/shared` sair do ar.

Todo erro sai como `{ code, message, details? }`, com `message` em pt-BR e `code` em maiúsculas. Erros 500 nunca vazam a mensagem original; ela vai ao log em JSON com o `requestId`, o mesmo do cabeçalho `x-request-id` da resposta (a API usa o recebido, se tiver só letras, dígitos, `.`, `_` ou `-` e até 128 caracteres, ou gera um). Todo log feito durante a requisição leva esse `requestId`.

**Códigos genéricos (pelo status HTTP):**

| Status | `code`              | Quando                                                                       |
| ------ | ------------------- | ---------------------------------------------------------------------------- |
| 400    | `VALIDATION_ERROR`  | Corpo ou parâmetro fora do contrato; `details` traz `{ field, message }`      |
| 400    | `BAD_REQUEST`       | Requisição malformada (JSON quebrado, id que não é UUID)                      |
| 401    | `UNAUTHORIZED`      | Sem token, token vencido ou inválido                                          |
| 403    | `FORBIDDEN`         | Conta sem o papel exigido (ex.: cliente em rota de `/admin`)                  |
| 404    | `NOT_FOUND`         | Não existe, ou é de outra conta (a API não revela qual dos dois)              |
| 409    | `CONFLICT`          | Conflito genérico com o estado do recurso                                     |
| 413    | `PAYLOAD_TOO_LARGE` | Corpo maior que o limite (100 KB no JSON, o padrão do Express)  |
| 429    | `TOO_MANY_REQUESTS` | Limite por IP (100/min) ou por conta estourado (inclui a cópia de dados, 5 por hora, melhor esforço por instância); tente de novo em instantes    |
| 5xx    | `INTERNAL_ERROR`    | Erro interno, sem detalhe; procure o `x-request-id` nos logs                  |
| 503    | `AUTH_UNAVAILABLE`  | Rota autenticada, token bem formado, e o JWKS do Supabase Auth fora do ar (prazo, rede ou 5xx) **sem nenhuma chave em cache**: não é token inválido, então o site não deve deslogar; tente de novo em instantes. Token realmente inválido, ou chave desconhecida com o cache válido, segue 401 |
| 503    | com código próprio  | Serviço de apoio fora do ar: `MAPS_UNAVAILABLE`, `DELIVERY_SETTINGS_MISSING`, `STORAGE_UNAVAILABLE` (não configurado, não respondeu em 4 s ou falha de rede; tabela abaixo) |
| 4xx    | `HTTP_ERROR`        | Status que a API não mapeia (ex.: 405, 415, 422 sem código próprio); mensagem genérica |

**Códigos de negócio do pedido e da conta** (o contrato do pedido está em `packages/shared/src/pedido/erros.ts`):

| Status | `code`                                                                                                 | Quando                                                                                            |
| ------ | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| 409    | `TOTAL_CHANGED`                                                                                        | O total mudou desde que o cliente viu; traz `ajustes` e `totalAtualCentavos`                      |
| 409    | `PENDING_ORDER`                                                                                        | Já existe pedido aguardando pagamento; traz `pedidoId`                                            |
| 409    | `COUPON_REJECTED`                                                                                      | O cupom não vale (prévia ou criação do pedido); traz `motivo` e a mensagem do cliente            |
| 409    | `OUT_OF_STOCK`                                                                                         | Falta estoque; traz `cervejas`                                                                    |
| 422    | `EMPTY_FRIDGE`, `ADDRESS_REQUIRED`, `OUT_OF_DELIVERY_AREA`                                             | Geladeira vazia; entrega sem endereço; endereço fora da área                                      |
| 422    | `UNDERAGE`, `BIRTH_DATE_REQUIRED`                                                                      | Menor de 18 anos; falta a data de nascimento                                                      |
| 401    | `ACCOUNT_NOT_FOUND`                                                                                    | `POST /me/profile`: o token ainda vale, mas a conta já foi excluída do Auth (não recria o perfil)
| 422    | `IDEMPOTENCY_KEY_REUSED`                                                                               | A mesma `Idempotency-Key` com outro corpo                                                         |
| 503    | `MAPS_UNAVAILABLE`, `DELIVERY_SETTINGS_MISSING`                                                        | Mapas fora do ar; entrega ainda não configurada pelo admin                                        |
| 503    | `STORAGE_UNAVAILABLE`                                                                                  | Foto do admin: o armazenamento (Supabase Storage) não está configurado (faltam `SUPABASE_URL` ou `SUPABASE_ANON_KEY`), ou não respondeu em 4 s / falha de rede (cada chamada ao Storage tem prazo de 4 s; o caminho de envio já foi gasto, então o admin envia a foto de novo)           |
| 409    | `ORDER_EXPIRED`, `PAYMENT_NOT_CONFIRMABLE`                                                             | Confirmar pagamento: o pedido venceu (e foi cancelado) ou já não aguarda pagamento                 |
| 409    | `ORDER_STATUS_CONFLICT`                                                                                | Ação do admin sobre um pedido que já mudou de status                                              |
| 409/422 | `ADDRESS_CONCURRENT_EDIT`, `ADDRESS_LIMIT_REACHED`, `ADDRESS_NOT_LOCATED`                             | Endereços: edição simultânea, limite por conta, endereço que o mapa não localiza                  |
| 409/422 | `BEER_NAME_TAKEN`, `CATEGORY_FULL`, `CATEGORY_NOT_FOUND`, `CATEGORY_NAME_TAKEN`, `CATEGORY_HAS_BEERS`, `STOCK_NEGATIVE`, `STOCK_BELOW_RESERVED`, `INVALID_PHOTO`, `PHOTO_PATH_INVALID` | Admin (catálogo, categorias, estoque e fotos) |

## Cupons (LB-53)

Spec: `docs/02-features/cupons.md`. Exige a migration `20261227130000_coupons` aplicada antes do deploy.

| Rota | O que faz |
| --- | --- |
| `GET /admin/cupons`, `POST /admin/cupons`, `PATCH /admin/cupons/:id/ativacao` `{ ativo }` | Admin: lista, cria e ativa ou desativa; não há edição nem exclusão |
| `POST /me/cupom` `{ codigo }` | Prévia sobre a Geladeira da conta: `{ cupom, subtotalCentavos, descontoCentavos }`; não gasta uso nem grava nada; 10 por minuto por conta |
| `POST /me/pedidos` com `cupom` | Confere o cupom de novo, com ele travado na transação, antes do total visto; `totalVistoCentavos` já vem com o desconto |

O desconto vale só sobre as cervejas, e o frete grátis olha o subtotal antes dele. Pedido com cupom traz `cupom` e `descontoCentavos`; sem cupom, os campos não vêm (vale zero). Cancelar ou vencer o pedido devolve o uso.

## Como criar um módulo

```
src/modules/<contexto>/
  domain/          entidades, value objects, regras puras e portas (interfaces), sem framework e sem outras camadas (ADR-005)
  application/     casos de uso; importa só domain, sem @nestjs, @prisma nem infra comum
  infrastructure/  adaptadores: repositórios Prisma, serviços externos
  presentation/    controllers e DTOs
  <contexto>.module.ts
```

Regras (verificadas no `pnpm lint` pelo dependency-cruiser):

- `domain` não importa framework nem outras camadas; `application` importa só `domain` e não importa `@nestjs`, `@prisma` nem `common/prisma|http|logging` (regras `domain-so-depende-de-domain`, `application-so-depende-de-domain` e `application-sem-framework`).
- `infrastructure` e `presentation` dependem de `application`/`domain`, nunca o contrário.
- O caso de uso recebe suas dependências pelo construtor, como portas declaradas em `domain`, e é testável sem Nest e sem banco, com repositórios em memória.
- Módulo de CRUD simples pode ter domínio fino, sem caso de uso artificial.

Exemplo (`modules/health`): `CheckHealth` (application) depende da porta `DatabaseHealth`; `PrismaDatabaseHealth` (infrastructure) a implementa; `HealthController` (presentation) a chama e devolve 503 quando o banco está fora; `health.module.ts` liga a porta (token `DATABASE_HEALTH`) à implementação.

Para validar a entrada, crie o DTO com `zodDto(schema)` (`common/validation/zod-dto.ts`) e use-o no `@Body()`; o pipe global devolve `VALIDATION_ERROR`. Marque controllers com `@ApiTags("<contexto>")` para o Swagger. Todo endpoint novo aparece no Swagger.

## Entrega do admin (`/admin/entrega`)

Só admin (sem token 401, cliente 403). Corpos e respostas seguem `admin/entrega.ts` de `@leguele/shared`; o Swagger descreve cada rota. Spec: `docs/02-features/admin.md`, "Contrato da API de entrega do admin".

| Rota                          | Efeito                                                                                                                                                                                                   | Resposta                                                                                                                                                   |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /admin/entrega`          | Configurações salvas: taxa base e valor por km (centavos), raio em km, mínimo do frete grátis (centavos) e a origem como endereço (`null` até o admin editá-la)                                          | `configuracoesDeEntregaDoAdminSchema`                                                                                                                      |
| `PUT /admin/entrega`          | Salva tudo; a API geocodifica a origem (sempre em Alagoas) e grava valores, endereço e coordenadas numa só escrita                                                                                       | o que ficou salvo; 400 faixa, CEP fora de AL ou campo a mais (inclui latitude e longitude); 422 `ADDRESS_NOT_LOCATED`; 503 `MAPS_UNAVAILABLE` (nada salvo) |
| `POST /admin/entrega/simular` | `{ destino: { tipo: "origem" } \| { tipo: "endereco", cep, rua, numero, bairro, cidade }, subtotalCentavos }`: distância, frete ou grátis e se está na área, com as configurações salvas. Não grava nada | `simulacaoDeFreteSchema`                                                                                                                                   |

- A mudança vale na próxima cotação e na criação do pedido, sem deploy; as distâncias dos endereços dos clientes são recalculadas na próxima cotação.
- PUT e simulador: 30 por conta por minuto (429). Os logs não guardam endereço.
- Banco: a migration `20261215120000_delivery_origin_address` só **adiciona** 5 colunas anuláveis (`origin_zip`, `origin_street`, `origin_number`, `origin_district`, `origin_city`) em `delivery_settings`. Em produção, só o Orchestrator a aplica (aviso ao Diego).

## Pedidos do admin (`/admin/pedidos`)

Todas as rotas exigem `Authorization: Bearer` de uma conta admin (sem token 401, cliente 403). Corpos e respostas seguem os schemas de `@leguele/shared` (`admin/pedidos.ts`); o Swagger descreve cada rota. Spec: `docs/02-features/admin.md`, "Contrato da API de pedidos do admin".

| Rota                                            | Efeito                                                                                                                                            | Resposta                                                    |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `GET /admin/pedidos?status=&cursor=&limite=`    | Fila de todos os clientes, do mais recente ao mais antigo; só id, número, status, data, total e bairro (sem nome, telefone nem endereço completo) | `filaDePedidosDoAdminSchema`; status ou cursor inválido 400 |
| `GET /admin/pedidos/:id`                        | Detalhe com itens, valores, histórico, endereço, cliente mínimo (nome e telefone) e motivo do cancelamento                                        | `pedidoDoAdminSchema`; 404 inexistente                      |
| `POST /admin/pedidos/:id/iniciar-preparo`       | Pago → Em preparo                                                                                                                                 | pedido atualizado                                           |
| `POST /admin/pedidos/:id/saiu-para-entrega`     | Em preparo → Saiu para entrega                                                                                                                    | pedido atualizado                                           |
| `POST /admin/pedidos/:id/marcar-como-entregue`  | Saiu para entrega → Entregue                                                                                                                      | pedido atualizado                                           |
| `POST /admin/pedidos/:id/cancelar` `{ motivo }` | Cancela de aguardando, pago ou em preparo; motivo de 1 a 120 caracteres, interno                                                                  | pedido cancelado                                            |
| `POST /admin/pedidos/:id/confirmar-pagamento`   | Pagamento simulado (já existia)                                                                                                                   | `confirmacaoDoPagamentoSchema`                              |

- Fora da ordem (ou perdendo uma corrida) responde 409 `ORDER_STATUS_CONFLICT`; nada muda.
- Cancelar em aguardando libera a reserva (sem movimento de estoque); em pago ou em preparo devolve o físico e grava o movimento `CANCELLATION`. A Geladeira do cliente não é restaurada.
- Escritas: 30 por conta por minuto (429). Os logs guardam só o id e o tipo do erro.

## Catálogo público (`GET /catalogo`)

Sem login. Os filtros vêm na URL e o valor inválido é **ignorado** (volta ao padrão), nunca rejeitado (spec `docs/02-features/catalogo.md`); o contrato é `catalogoQuerySchema` em `@leguele/shared` (`catalogo/query.ts`).

| Parâmetro     | Valor                                                                 |
| ------------- | --------------------------------------------------------------------- |
| `categoria`   | slug da categoria                                                     |
| `teor`, `ibu`, `preco` | id da faixa (`faixasDeFiltro`)                               |
| `busca`       | texto livre, 2 a 60 letras (LB-37): todas as palavras, sem acento nem maiúsculas, em nome, estilo, categoria, descrição e notas de sabor; filtra em memória, sem índice nem migration |
| `disponiveis` | `true` mostra só quem tem estoque (estoque menos reservas válidas)   |
| `ordem`       | `relevancia` (padrão), `menor-preco`, `maior-preco`, `mais-novas`     |

`GET /catalogo/:slug` devolve o detalhe da cerveja ativa (404 se inativa ou inexistente).

## Categorias do admin (`/admin/categorias`)

Só admin (sem token 401, cliente 403). Corpos e respostas: `admin/categoria.ts` em `@leguele/shared`; sem migration (LB-74).

| Rota                          | Efeito                                                                                                      |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `GET /admin/categorias`       | Lista por ordem, com `totalDeCervejas` e `cervejasAtivas` de cada uma                                       |
| `POST /admin/categorias`      | `{ nome, ordem? }`: o slug nasce do nome e nunca muda; sem `ordem`, entra depois da última; nome repetido (sem diferenciar maiúsculas) 409 `CATEGORY_NAME_TAKEN` |
| `PATCH /admin/categorias/:id` | `{ nome?, ordem? }` (ao menos um); o slug não muda                                                           |
| `DELETE /admin/categorias/:id` | 204 só sem cervejas; com cervejas 409 `CATEGORY_HAS_BEERS`; uma cerveja criada na categoria durante o apagar vence a corrida (a categoria é travada) |

Escritas: 30 por conta por minuto, divididas entre as três (429); ler não gasta cota.

## Cópia dos dados da conta (`GET /me/dados`, LGPD)

Qualquer conta logada baixa **os próprios dados** (o id vem do token): JSON versionado (`versao: 1`) com conta, endereços, Geladeira e todos os pedidos, no formato de `exportacaoDeDadosSchema`. Nunca leva o motivo de cancelamento nem registro interno (chaves de idempotência, reservas, movimentos de estoque). A resposta tem `Content-Disposition: attachment; filename="leguele-meus-dados.json"` e `Cache-Control: no-store`, **só no 200** (401, 404 e 429 saem sem eles). Limite de **5 por hora por conta**, em memória por instância: melhor esforço, não garantia, em serverless. Pedidos sem teto (aceito no portfólio). Excluir a conta pela API não existe: segue o roteiro manual da seção 6 de `docs/04-arquitetura/runbook-de-incidentes.md`.

## Fluxo do pedido, passo a passo (para quem testa na mão)

Com a API local no ar (`pnpm dev`), abra o Swagger em http://localhost:3333/docs. Todas as rotas de `/me/*` e `/admin/*` pedem `Authorization: Bearer <access_token>`, o token da sessão do Supabase Auth (faça o login no site e copie o `access_token`, ou peça ao Supabase local). Os exemplos abaixo usam `$TOKEN` e `$API=http://localhost:3333`; nenhum valor de segredo vai neles. Valores em centavos.

1. **Perfil** (primeira vez): `curl -X POST $API/me/profile -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d '{"nome":"Ana Souza","dataNascimento":"15/03/1992","aceite":true}'` → 201.
2. **Endereço** (CEP de Alagoas, começa com 57): `curl -X POST $API/me/enderecos ... -d '{"cep":"57035-000","rua":"Rua do Sol","numero":"100","bairro":"Farol","cidade":"Maceió","uf":"AL"}'` → 201 com o `id` do endereço.
3. **Geladeira** (o carrinho da conta): `curl -X PUT $API/me/geladeira ... -d '{"itens":[{"cervejaId":"<id do GET /catalogo>","quantidade":2,"precoVistoCentavos":3200}]}'` → 200, com ajustes se algo mudou.
4. **Frete**: `curl $API/me/enderecos/<id>/frete -H "Authorization: Bearer $TOKEN"` → `{ "naArea": true, "freteCentavos": 1300, "gratis": false }`.
5. **Criar o pedido** (o cabeçalho `Idempotency-Key` é obrigatório: 16 a 128 caracteres de letras, dígitos, `_` e `-`; repetir a mesma chave com o mesmo corpo devolve o mesmo pedido, sem duplicar): `curl -X POST $API/me/pedidos ... -H "Idempotency-Key: minha-chave-0123456789" -d '{"modo":"entrega","enderecoId":"<id>","pagamento":{"tipo":"pix"},"totalVistoCentavos":7700}'` → 201 com `id`, `numero`, `status: "aguardando-pagamento"`, `validoAte` (30 minutos), `itens` e totais. Preço, itens e frete vêm do servidor, não do corpo. `pagamento` aceita `{"tipo":"pix"}`, `{"tipo":"cartao","parcelas":1}` a `12` ou `{"tipo":"boleto"}`; na retirada use `"modo":"retirada"` e omita o endereço. Erros comuns: `TOTAL_CHANGED` (409, o total mudou), `PENDING_ORDER` (409), `EMPTY_FRIDGE` (422).
6. **Confirmar o pagamento** (simulado, nenhum pagamento é real): `curl -X POST $API/me/pedidos/<id>/confirmar-pagamento ...` → 200 `{ "emailEnviado": false }` (sem provedor de e-mail). O pedido vira `pago` e o estoque baixa; repetir não baixa de novo. Passados os 30 minutos, responde `ORDER_EXPIRED`.
7. **Meus pedidos**: `GET /me/pedidos` (20 por página; `proximoCursor` volta em `?cursor=`, e `?status=` filtra) e `GET /me/pedidos/<id>` (detalhe). Pedido de outra conta responde 404.
8. **Cancelar**: o cliente não cancela pela API; o pedido aguardando pagamento expira sozinho (cron e checagem no uso) e o admin cancela com `POST /admin/pedidos/<id>/cancelar` `{"motivo":"cliente desistiu"}` (de aguardando, pago ou em preparo; devolve o estoque).

Todas as respostas de erro seguem o [contrato de erro](#contrato-de-erro) acima. `GET /health` devolve `{ status, database, version }`, com `version` igual ao SHA curto do commit no ar (ou `local`).

## Cron de expiração de pedidos

`GET /cron/expirar-pedidos` cancela os pedidos aguardando pagamento vencidos (até 100 por disparo; o resto sai no disparo seguinte). A rota é pública e só aceita `Authorization: Bearer <CRON_SECRET>`. Responde `{ "expirados": n, "falhas": n }` e grava um log `info` "Cron de expiração concluído" com os dois números, mesmo quando nada venceu.

- `CRON_SECRET`: segredo aleatório de **no mínimo 32 caracteres** (a chave fica em `.env.example`, sem valor). Sem ele, a rota recusa tudo (401) e, em produção, a API avisa no boot; com menos de 32 caracteres, também avisa.
- **Keep-alive do Supabase:** a cada disparo autorizado o cron também faz `GET ${SUPABASE_URL}/auth/v1/health` e `GET ${SUPABASE_URL}/rest/v1/` com a chave pública (`SUPABASE_ANON_KEY`), prazo de 3 s cada, e registra só o alvo e o status HTTP. Nunca derruba o cron. O objetivo é gerar atividade no projeto por fora do Prisma, porque o plano Free pausa o projeto após 7 dias sem atividade (24/12/2026). **A eficácia é uma hipótese a validar no painel depois de 7 dias ou mais** (o Supabase não documenta quais chamadas contam), e **um projeto já pausado não acorda por aqui** (só o "Restore project" no painel). O `/health`, que é público, não dispara o keep-alive.
- A plataforma (Vercel) envia o segredo como Bearer no cron diário; o cadastro do cron e do segredo é do deploy (LB-8).
- A validade de 30 minutos vale pela checagem no uso; o cron só limpa o que sobrar (`docs/03-decisoes/ADR-002-hospedagem-api.md`).

## Entrada serverless (Vercel)

`api/index.ts` é a entrada da função: cria o aplicativo uma vez por instância (`createApp`, a mesma configuração do `main.ts`) e o reaproveita entre invocações; não chama `listen` nem lê `.env` (`api-vercel`).

- `GET /live` responde 200 sem tocar no banco (cold start e fumaça do deploy); `GET /health` continua o estado da API e do banco e traz `version` (SHA curto do commit, de `VERCEL_GIT_COMMIT_SHA`, ou `local`): serve para conferir o que está no ar depois de um deploy. Só o commit entra; qualquer outra variável nunca aparece na resposta.
- Em produção (`NODE_ENV=production` ou qualquer `VERCEL_ENV`): o Swagger fica desligado (`/docs` e `/docs-json` dão 404) e a CSP do helmet fica ligada; `WEB_ORIGIN` é **obrigatório** (uma única origem `https`, sem curinga, caminho, barra final nem vírgula) e, se faltar ou for inválido, a função não sobe.
- O CORS libera só `WEB_ORIGIN` e nunca liga `Allow-Credentials` (a API recebe `Authorization: Bearer`, sem cookie).
- `trust proxy` de 1 salto (nunca `true`): o limite por IP conta o último valor do `X-Forwarded-For`, o que a Vercel acrescentou, e não o forjado pelo cliente.
- Bundle e `vercel.json` da função (rota e cron) são a fatia 2 de `api-vercel`.

## Mapas do MVP (MAPS_ADAPTER)

O MVP não usa serviço externo de mapas (`enderecos-entrega`, decisão de 26/11): a API tem um adaptador **local**, determinístico e sem rede, atrás das portas `Geocoder` e `RouteCalculator`.

- `MAPS_ADAPTER=local` liga o adaptador: as coordenadas são uma aproximação pelo bairro de Maceió (ou pelo centro da cidade, deslocado pelo CEP) e a distância é a linha reta até a origem; o raio e o frete seguem as configurações de entrega.
- Município de Alagoas fora da tabela (a tabela traz Maceió e as cidades vizinhas) usa o ponto central do estado: a linha reta passa bem de 25 km e o endereço é salvo como **"Fora da área"**. Só outra UF não é achada (`ADDRESS_NOT_LOCATED`).
- Ausente ou com outro valor, a API fica **não configurada** (fail-closed): salvar endereço e cotar frete respondem 503 `MAPS_UNAVAILABLE`.
- Para o ambiente local, defina `MAPS_ADAPTER=local` no `apps/api/.env` e reinicie a API (o watch não relê o `.env`); o Playwright já passa a variável à API que ele sobe.
- O adaptador real (Geoapify ou outro, com conta e chave) é pós-MVP.

## Pool de conexões (serverless)

`src/common/prisma/pool-config.ts` fixa as opções do `PrismaPg`, que antes usava os padrões do `node-pg` (sem prazo e com até 10 conexões): `connectionTimeoutMillis` 5000 (conectar ou esperar vaga no pool), `query_timeout` 8000, `keepAlive` ligado e `max` **3**. A `DATABASE_URL` não muda aqui (é do Diego); 3 conexões por instância servem tanto ao pooler em modo de transação (porta 6543) quanto ao de sessão (5432), e várias instâncias serverless somam conexões no pooler.

- **Por que 3 e 1 criação de pedido por vez:** cada criação ocupa 2 conexões, a da transação e a da leitura da Geladeira/cotação lá dentro, e o resto da API (catálogo, `/health`, frete) precisa de pelo menos 1. Por isso `maxConcurrentCreations(max)` é `floor((max - 1) / 2)` (3 -> 1, 5 -> 2, 10 -> 4), ou seja, `2 * criações < max`. As demais criações esperam numa fila em memória, antes de abrir a transação. No `carga-leve.integration.test.ts` (20 clientes simultâneos, banco local) o `POST /me/pedidos` teve p50 de ~60 a 80 ms e p95 de ~110 ms por requisição (medido em 26/12; é a requisição inteira, e o banco de produção está mais longe, então é piso, não promessa). Daí 20 criações em fila levariam da ordem de 1 a 2 s (conta 20 x ~75 ms, não medida em produção).
- **Correção:** a primeira versão deste PR limitava as criações a `max - 1` (2 com o pool de 3). Estava errado: o teste de carga (`carga-leve.integration.test.ts`, 20 clientes disputando 31 unidades) passou a dar respostas 500 (P2028 de `maxWait`, p95 de 5 a 10 s). Medido, 3 rodadas por configuração: `max` 3 com 2 criações 0/3, 4 com 3 0/3, 4 com 2 0/3, 5 com 4 2/3, 5 com 3 0/3, 5 com 2 3/3, 10 com 4 3/3 e 3 com 1 criação 6/6.
- **Prazos de espera da criação:** a fila em memória espera no máximo **8 s** (`ORDER_QUEUE_TIMEOUT_MS`); depois a transação espera até **5 s** por uma conexão (`maxWait` 5000, o mesmo prazo do pool; o padrão do Prisma seria 2 s) e pode levar até **15 s**. Pior caso: 8 + 5 + 15 = **28 s depois da autenticação (JWKS até 3 s)**, abaixo dos 30 s do `maxDuration`. Esse 28 s só conta a criação e não inclui o JWKS frio: o pior caso teórico (3 + 8 + 5 + 15 = 31 s) só ocorre com o Auth lento e o banco degradado ao mesmo tempo, e o 504 da Vercel é coberto pela `Idempotency-Key`; se o log mostrar isso, reduzir a fila para 6 s.
- **Estouro vira 503 `ORDER_BUSY`:** passar de 8 s na fila, ou o `P2028` da transação (sem conexão no `maxWait` ou transação expirada), responde **503** com o código `ORDER_BUSY` e a mensagem "Muitos pedidos agora, tente de novo" (texto vetável pelo Diego), em vez do 500 "Erro não tratado" de antes. O log é um aviso enxuto ("Criação de pedido ocupada"). Quem desiste sai da fila e não leva a vaga de ninguém. Nada fica gravado (a fila vem antes da transação e o `P2028` faz rollback), então o cliente tenta de novo com a mesma `Idempotency-Key` e o pedido sai uma vez só. O checkout do site já trata o 503 com a mensagem genérica "Não foi possível finalizar o pedido agora. Tente de novo.", mantém o carrinho e reaproveita a chave; o código `ORDER_BUSY` serve ao log e ao diagnóstico (não está no `@leguele/shared`). Não há `Retry-After`: nenhum cliente o lê.
- O `/health` e as rotas autenticadas usam o mesmo pool: durante um pico de criações, ficam na fila por milissegundos.

## Limite de requisições (THROTTLE_LIMIT)

O limite global é de 100 requisições por IP por minuto, contado em memória. Quem roda vários E2E ou agentes no mesmo `127.0.0.1` pode receber `429` (o site mostra erro). Para o ambiente local, defina `THROTTLE_LIMIT` no `apps/api/.env` (ex.: `10000`) e reinicie a API (o watch não relê o `.env`); o Playwright já passa `THROTTLE_LIMIT=10000` à API que ele sobe fora do CI.

- Opcional; ausente ou inválido (vazio, zero, negativo, decimal, texto) vale 100. Nunca é ilimitado.
- Produção é `NODE_ENV=production` ou qualquer `VERCEL_ENV` (preview inclusive, porque o endereço é público): lá o valor é limitado a 1000. Só o local e o E2E (sem `VERCEL_ENV`) aceitam valor maior. Não defina um valor alto no deploy.

## Pendências conhecidas

Follow-ups da revisão do #129, fora do escopo desta entrega:

- **`trust proxy`:** atrás do proxy da Vercel o limite de 100 req/min por IP enxerga o IP do proxy; configurar `trust proxy` junto do deploy (LB-8, #17).
- **Pool do Postgres:** definir `connectionTimeoutMillis` no `PrismaPg`, para o health não esperar indefinidamente com o banco fora.
- **Cabeçalhos:** o CSP do helmet fica desligado fora de produção por causa do Swagger UI (em produção o helmet usa o padrão e o `/docs` não existe). O log de erro grava só o caminho, sem a query string, e o `x-request-id` recebido é validado (letras, dígitos, `.`, `_`, `-`, até 128).
- **`db:diff` duplicado:** o script `db:diff` repete o que `db:check` faz; manter só um.
- **Dois mecanismos de env:** `process.loadEnvFile()` no `main.ts` e `dotenv` no `prisma.config.ts`; unificar (a validação de variáveis com Zod é o LB-9, #18).
- **Porta do health:** `DatabaseHealth` ainda está em `application/`; pelo ADR-005 as portas ficam em `domain/`. Mover junto do primeiro módulo de negócio.
