---
tipo: rascunho
status: aguardando o Diego
atualizado: 2026-12-16
tags:
  - inbox
  - entrega
---

# Material de entrega (rascunho)

Textos de apoio para a entrega de 23/12 ([[plano-de-encerramento]]). **Rascunho do Spec, para o Diego revisar e editar:** tudo o que descreve a marca e o autor é dele (item 2 da política de autonomia). **Só fatos do repositório, dos ADRs e das notas**; nada de número de acesso, venda ou cliente real. Onde um fato ainda depende de decisão ou de conferência, está marcado.

## 1. Descrição curta (LinkedIn e portfólio)

Versão curta, 4 linhas:

> **Leguelé Beer** é um projeto de portfólio, sem fins lucrativos: uma loja online de cervejas artesanais, pensada para o celular, com dados fictícios. O cliente monta a compra numa "Geladeira", escolhe o endereço e finaliza o pedido; o admin acompanha a fila, o estoque e os produtos. Nenhum pagamento é real e nada é vendido ou entregue. Feito com Next.js, NestJS, Prisma e Supabase, publicado na Vercel, com testes automatizados e CI.

Versão em uma linha (para campos curtos):

> Loja online de cervejas artesanais feita como projeto de portfólio, sem fins lucrativos e sem venda real: Next.js, NestJS, Prisma e Supabase.

Notas para o Diego:
- A frase "nenhum pagamento é real" segue o [[ADR-020-aviso-de-portfolio-no-pagamento]] e o [[ADR-024-fluxo-direto-a-pagamento-confirmado]] (pagamento só visual, sem gateway).
- "Dados fictícios" e "sem venda": ver os Termos ([[termos-privacidade]]) e o README.
- Links a acrescentar quando o Diego quiser: site `https://leguele-web.vercel.app` e o repositório (ver [[checklist-producao]], seção 1).

## 2. Seis destaques técnicos, com prova no repositório

| # | Destaque | O que o código faz | Onde está a prova |
| --- | --- | --- | --- |
| 1 | **Idempotência na criação do pedido** | Cabeçalho `Idempotency-Key` (16 a 128 caracteres, vale 24 horas): repetir a mesma chave devolve o mesmo pedido, sem duplicar. A criação roda numa transação que serializa o cliente com `pg_advisory_xact_lock`. | [[ADR-019-criacao-do-pedido-serializada-por-cliente]]; `apps/api/src/modules/order/infrastructure/prisma-order-creation.ts`; testes de duplo clique em `apps/api/src/modules/order/presentation/order.controller.integration.test.ts` (mesma chave e chaves de duas abas deixam um pedido só) e o fluxo de ponta a ponta em `pedido-fluxo-completo.integration.test.ts`, na mesma pasta |
| 2 | **Reserva de estoque sem venda em dobro** | O pedido reserva as unidades e trava as linhas das cervejas em ordem de id (`SELECT ... FOR UPDATE`); só a reserva válida conta na quantidade disponível. | `prisma-order-creation.ts`; teste de carga leve: **20 clientes disputando 31 unidades (cada um quer 2) resultam em 15 pedidos, 5 recusas 409 e 30 unidades reservadas, nunca mais que o estoque** (`apps/api/src/carga-leve.integration.test.ts`) |
| 3 | **CI e testes de ponta a ponta** | A cada PR: lint, formatação, regra de camadas (dependency-cruiser), typecheck, migrations em sincronia com o schema, testes de unidade, **cobertura mínima de 80% de linhas** em domain e application da API, testes de integração com banco, build e E2E com Playwright em viewport de celular. Existe também a porta de `pnpm audit` com lista de exceções (`scripts/audit-gate.mjs`), **mas o passo no workflow ainda depende do Diego** ([[pnpm-audit-no-ci-passo-a-passo]]): só cite como parte do CI depois que ele existir. | `.github/workflows/ci.yml`; `apps/api/vitest.config.ts` (`thresholds: { lines: 80 }`); `apps/web/e2e/*.spec.ts` (mais de 60 specs, incluindo acessibilidade com axe e alvos de toque de 44 px); `scripts/audit-gate.mjs` (porta pronta, passo no CI pendente) |
| 4 | **Segurança: JWT assimétrico, rotas fechadas e CSP** | A API só aceita tokens ES256 ou RS256 verificados pelo JWKS (HS256 recusado); **toda rota exige token** e só abre quem leva `@Public()`; o papel vem do banco, e recurso de outra conta responde 404. O site manda CSP, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy` e `Permissions-Policy`, sem `X-Powered-By`. | [[ADR-008-token-jwks-assimetrico]], [[ADR-009-guard-global-fechado]]; `apps/web/src/lib/seguranca/cabecalhos.ts` e `cabecalhos.test.ts`; `apps/web/e2e/cabecalhos-de-seguranca.spec.ts`. Limite honesto: a CSP usa `'unsafe-inline'` porque o Next injeta scripts inline e não há nonce (decisão registrada em [[2026-12-15]]) |
| 5 | **Observabilidade: `requestId` em todo log** | Cada requisição ganha um identificador (`x-request-id`, aceito do cliente só se for seguro, ou um UUID) presente em **todo log da requisição** e na resposta; erro 5xx é logado sem mensagem nem corpo, para não vazar dado pessoal. `/health` devolve o estado do banco e a versão (SHA curto) do deploy. | `apps/api/src/common/http/request-id.middleware.ts`; [[observabilidade-producao]] e [[runbook-de-incidentes]]; [[checklist-producao]], seção 9 |
| 6 | **Teste de carga leve e seguro** | 20 clientes simultâneos leem o catálogo e o `/health` e criam pedidos da **mesma** cerveja; o teste afirma zero respostas 5xx e que o p95 de cada operação fica abaixo do teto. Roda só em localhost e no banco de teste, sem dependência nova (`fetch` em paralelo). | `apps/api/src/carga-leve.integration.test.ts` |

Observações:
- Os destaques 1 e 2 compartilham o ADR-019, que ainda está **proposto**: o Diego decide o aceite ([[aceite-adrs-019-e-025]]).
- O número exato de testes e de specs varia a cada PR; se for citar, **conte no dia** (`pnpm test` e `ls apps/web/e2e`) em vez de usar um número deste rascunho.
- Cobertura de 80% é o **mínimo exigido** pelo CI, não o valor medido.

## 3. Cinco decisões de arquitetura mais interessantes

Escolhidas pelo trade-off real (cada uma tem alternativas descartadas no ADR). Todas aceitas, exceto onde indicado.

1. **Pagamento só visual, direto a "Pagamento confirmado"** ([[ADR-020-aviso-de-portfolio-no-pagamento]] e [[ADR-024-fluxo-direto-a-pagamento-confirmado]], substituindo o [[ADR-004-mercado-pago]] e o [[ADR-018-pagamento-simulado]]). Um portfólio não deve cobrar nem parecer que cobra: sem gateway, webhook nem dado de cartão, e um aviso de projeto sem fins lucrativos no fim do fluxo. Mostra a história de duas decisões que se corrigem (ADR substituído, não editado).
2. **API NestJS como função serverless única, empacotada com esbuild** ([[ADR-002-hospedagem-api]] e [[ADR-022-funcao-serverless-empacotada-com-esbuild]]). Sem fila, Redis nem processo longo, para caber no plano gratuito; o bundle ESM único nasceu de um erro real (`ERR_REQUIRE_ESM`) no preview de 14/12. O cron diário só limpa o que sobrar, porque a validade de 30 minutos é checada no uso.
3. **Criação do pedido serializada por cliente, tudo no banco** ([[ADR-019-criacao-do-pedido-serializada-por-cliente]], **proposto**). Trava consultiva por cliente e trava das cervejas em ordem fixa, em vez de fila ou Redis; garante um pedido pendente por cliente, nenhuma venda além do estoque e idempotência.
4. **Token assimétrico (JWKS) e guard global fechado** ([[ADR-008-token-jwks-assimetrico]] e [[ADR-009-guard-global-fechado]]). Recusar HS256 impede que quem conheça o segredo compartilhado forje tokens; rota esquecida fica protegida por padrão, e o papel nunca vem do token.
5. **Monorepo com camadas verificadas por ferramenta** ([[ADR-005-monorepo-camadas]]). Um repositório com `apps/web`, `apps/api` e `packages/shared` (Zod compartilhado entre os dois lados); na API, `domain` não importa framework e isso é checado no CI pelo dependency-cruiser.

Menções que também contam: operação em plano gratuito com a pausa do Supabase Free de 24/12 resolvida e documentada ([[2026-12-24]], [[monitor-externo-health]], [[runbook-de-incidentes]]), [[ADR-006-merge-por-agentes]] e [[ADR-023-dupla-verificacao-sem-o-codex]] (processo de revisão em duas camadas), [[ADR-021-merge-vira-deploy-na-vercel]] e [[ADR-025-limites-de-requisicao-em-memoria-por-instancia]] (**proposto**; limite por instância, sem custo).

## 4. O que conferir antes de publicar

- Os links do site e do repositório (e se o repositório fica público até a data de entrega; **o prazo de 23/12 passou**, o Diego define a nova data, ver [[plano-de-encerramento]], seção 0.2).
- Que a descrição não diga "venda", "entrega" nem "clientes" no sentido real.
- Se o Diego quer citar o uso de agentes de IA no processo: é decisão dele (as regras de atribuição do projeto valem para commits, PRs e mensagens, não para um texto de portfólio que ele assina).
