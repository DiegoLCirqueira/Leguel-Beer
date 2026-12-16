---
tipo: plano
atualizado: 2026-12-16
prazo: 2026-12-23
tags:
  - inbox
---

# Plano de encerramento (prazo: 23/12/2026)

Do que falta para o projeto estar **finalizado** como peça de portfólio. Proposta do Spec, vetável pelo Orchestrator e pelo Diego. Estado de partida em 16/12: código das telas completo ([[inventario-telas]]), produção no ar na Vercel e no Supabase com 31 migrations ([[vercel-projetos-e-cron]]), README já reescrito (#561), API e site de novo fazendo deploy (`f7201fe`, `55abc75`), `/health` com a versão no ar, cabeçalhos de segurança e CSP no site (#562 a #570) e roteiro de restauração ensaiado ([[restauracao-do-supabase-passo-a-passo]]), restando o que está abaixo. Os termos e a regra de merge seguem o `CLAUDE.md`; os prazos intermediários são sugestão.

## 0. Já feito até 16/12 (marcado)

| Feito | Onde está | Prova |
| --- | --- | --- |
| [x] **Índices da fila de pedidos** (#529) e **auditoria dos índices** (sem migration nova) | [[auditoria-de-indices]], migration `20261216120000` aplicada em produção (31 migrations) | 31 migrations em produção, sem `migrate status` pendente |
| [x] **Cabeçalhos de segurança e CSP** no site, sem `X-Powered-By` | [[checklist-producao]] seção 5 | commit `55abc75d` |
| [x] **`/health` devolve a versão no ar** (SHA curto) | [[checklist-producao]] seções 4 e 9 | commit `89824713`; **em produção (Devops, 16/12):** `GET /health` → `{status: ok, database: up, version: 7cd8c50}` |
| [x] **Limites de requisição** (por IP e por conta) e o ADR que os explica | [[ADR-025-limites-de-requisicao-em-memoria-por-instancia]] (proposto) | #524; **falta o aceite do Diego** |
| [x] **413 `PAYLOAD_TOO_LARGE`**, `requestId` em todo log, contagem do cron de expiração | [[observabilidade-producao]] | `abb7cd1e`, `02b263e4`, `1653a1c4` |
| [x] **Roteiro de restauração** do Supabase ensaiado em banco local | [[restauracao-do-supabase-passo-a-passo]] | `f7201fe3` |
| [x] **Roteiro de demonstração** (5 minutos, nomes exatos de botões) | [[roteiro-de-demonstracao]] | `ad01996b`, `d601d4ff` |
| [x] **Checklist de produção** e **limites dos planos gratuitos** | [[checklist-producao]], [[limites-e-custos-free]] | `6b8b5398`, `a3692c87` |
| [x] **Auditorias:** dependências, índices, vault e LGPD | [[auditoria-de-dependencias]], [[auditoria-de-indices]], [[auditoria-lgpd]] e a revisão do vault (#592) | notas no mapa |
| [x] **README reescrito** (#561); falta só prints | seção 2 | `c8ea56d2` |
| [x] **Teste de carga leve** da API e Geladeira sem transação na leitura | `carga-leve.integration.test.ts` | `7b70af2d` |
| [x] **Site e API voltaram a fazer deploy** depois do limite de 100 deploys | [[vercel-projetos-e-cron]] | `f7201fe`, `55abc75`; **prova de produção (Devops, 16/12):** API **Ready** na versão `7cd8c50` (inclui o #589 `7b70af2d` e o cleanup `629486c3`), smoke 4/4 e Geladeira carregando sem erro no portal Android. O site tem a prova só pelo deploy `55abc75`; reconferir na conferência de 17/12 |

## 0.1. O que falta, por dono e data (resumo)

**Banda** (Orchestrator, Devops, Front, Back, Reviewer, Spec); **Diego** só no que é dele (item 1 a 8 da política de autonomia).

| Até | Dono | O que falta |
| --- | --- | --- |
| **17/12** | Diego | Preencher a **origem do frete** em `/admin/entrega` |
| 17/12 | Orchestrator e Devops | Confirmar no painel que os dois projetos estão **Ready** no último commit de código e que `/health` traz a versão; rodar o smoke ([[checklist-producao]] seção 9) |
| 17/12 | Spec | PR do **texto legal** (spec pronta no #595): o **Front implementa** `legal.ts`, `legal-versions.ts` e os 2 testes que fixam as datas, em PR de código, com Reviewer e Back |
| 18/12 | Diego | **Backup:** plano (pago ou não), onde guardar os dumps, cadência |
| 18/12 | Diego | **Aceitar ou vetar** o ADR-019 e o ADR-025 ([[aceite-adrs-019-e-025]]) |
| 19/12 | Diego | **Conferência visual** de todas as telas (uma mensagem com os ajustes); entregar o **chapéu do avatar** (ou aceitar o ícone); decidir as pendências antigas (texto legal, logo e arte, piso de 9 px, moldura da Geladeira, LB-124) |
| 19/12 | Diego | Criar o **passo do `pnpm audit`** no workflow pela interface ([[pnpm-audit-no-ci-passo-a-passo]]); opcional: [[ci-ganhos-de-tempo]] |
| 19 a 21/12 | Front e Back | **Correções da conferência visual**, em PRs pequenos e em lote por tema (orçamento de deploys) |
| 20/12 | Spec | Aceite dos ADRs aplicado (só o campo `status`); mapa, glossário, daily e handoff em dia; **prints no README** (Front ou Devops capturam, Spec insere) |
| 20/12 | Orchestrator | Revisão de **segredos e atribuição** no repositório e nas notas (varredura) |
| **21/12** | Orchestrator | **Congelamento de código:** nenhum PR de código aberto; último deploy verde; **1º dump** de backup (com a decisão do Diego) |
| **21/12** | Diego (ou Orchestrator com a credencial dele) | **Revogar o token do GitHub**; apagar segredos temporários da sessão (seção 3) |
| 22/12 | Orchestrator, Devops e Reviewer | **Produção de ponta a ponta** no celular pelo [[roteiro-de-demonstracao]] e pelo [[checklist-producao]]; daily e handoff finais |
| **23/12** | Diego | **Entrega:** link do site e do repositório; correção só crítica, com autorização dele |
| Depois de 23/12 | Diego | **Apagar os dados de demonstração** ao desligar o site (Política de Privacidade) |

## 1. O que falta para "finalizado" (detalhe)

| # | Item | Dono | Quando | Critério de pronto |
| --- | --- | --- | --- | --- |
| 1 | **Conferência visual das telas** (ordem do Diego: "só aí ele verifica") | Diego | 17 a 19/12 | Lista de ajustes em 1 mensagem; cada ajuste vira PR do Front |
| 2 | **Origem do frete** preenchida em `/admin/entrega` | Diego | 17/12 | Uma cotação de frete em produção devolve valor (Orchestrator confere) |
| 3 | **Chapéu de lúpulo do avatar** ([[decisoes-pendentes-conta-enderecos]], ponto 7) | Diego entrega a imagem; Front aplica | até 19/12 | Imagem da marca na Conta; se não vier, o ícone atual passa a ser definitivo e a spec [[conta]] muda |
| 4 | **Backup** ([[backup-e-restauracao-supabase]]): plano pago ou não, onde guardar os dumps, cadência | Diego decide; Orchestrator executa | decisão até 18/12; 1º dump antes do congelamento | 1 dump restaurável guardado fora do repositório e fora de qualquer nota |
| 5 | **Passo do `pnpm audit` no workflow** ([[pnpm-audit-no-ci-passo-a-passo]]; na mesma edição do workflow cabe a proposta [[ci-ganhos-de-tempo]], opcional) | Diego (interface do GitHub, escopo `workflow`) | até 19/12 | CI roda a porta `scripts/audit-gate.mjs` e falha fechado; exceção de `minimatch` vale até 2027-01-15 ([[auditoria-de-dependencias]]) |
| 6 | **ADRs propostos viram aceitos** (texto pronto em [[aceite-adrs-019-e-025]], o Diego responde "aceito" ou "veto"): [[ADR-025-limites-de-requisicao-em-memoria-por-instancia]] e [[ADR-019-criacao-do-pedido-serializada-por-cliente]] (proposto desde 16/11) | Orchestrator, com o Back | até 20/12 | Só o campo de status muda; nenhum texto aceito é editado |
| 7 | **Deploy de produção da `main` em dia** depois do limite de 100 deploys da Vercel (**site e API já voltaram a fazer deploy**; falta a conferência final) | Devops e Orchestrator | 17/12, e de novo no congelamento | Site e API em produção no commit mais recente da `main` (`/live` e `/health` 200; Logs sem `error` novo em 10 minutos), sem forçar redeploys em cascata ([[observabilidade-producao]]) |
| 8 | **Pendências antigas do Diego** (handoff): texto legal (Termos item 3, Privacidade item 1, "Retirada", "R$ 150" fixo), logo e arte, piso de 9 px, moldura da Geladeira, fotos de rótulos de terceiros (LB-124) | Diego | até 19/12 | Cada uma decidida ou registrada como "fica como está" no handoff; texto legal só muda por ordem dele ([[checklist-specs-vs-design]]) |
| 9 | **Correções da conferência visual** | Front (e Back se tocar API) | 19 a 21/12 | PRs pequenos, dupla verificação, em lote por tema ([[vercel-projetos-e-cron]], orçamento de deploys) |

## 2. Checklist de entrega de portfólio

- [x] **README reescrito** (#561, `c8ea56d2`, 16/12): site no ar (`leguele-web.vercel.app`), aviso sem fins lucrativos, funcionalidades na `main` e 5 passos para rodar. **Falta só:** **prints** (celular, 390 px: Início, Catálogo, Produto, Geladeira, Finalizar pedido, Pagamento confirmado, Conta, Admin) e, se couber, um GIF do fluxo de compra; links para os ADRs. Dono: Front ou Devops captura pelo portal "Leguelé iPhone 390" ou pelo site publicado; Spec insere no README; o Orchestrator confere.
- [x] **Aviso de projeto sem fins lucrativos no que já está no ar** ([[ADR-020-aviso-de-portfolio-no-pagamento]]): o README, o aviso de "Finalizar pedido" e "Pagamento confirmado" e as descrições de metadados ([[identidade-visual]], "Metadados") já dizem que **nenhum pagamento é real**. Nada de marca nova.
- [ ] **Aviso de portfólio nos Termos** (item 1, "projeto de portfólio, sem fins lucrativos... pagamento apenas visual"): a spec está pronta no #595 e **só vale quando o Front a implementar** (PR de código) e esse PR mergear.
- [ ] **ADRs**: todos `aceito` ou `substituído` (itens 6 acima), com o índice em [[mapa-do-projeto]] conferido.
- [ ] **Docs em dia**: daily e handoff do último dia, [[lista-telas-redesign]], [[inventario-telas]] e as specs com `status: pronto` ([[mapa-do-projeto]] linka todas as notas novas).
- [ ] **Sem segredo no repositório nem nas notas**: varredura final (chaves, URLs de banco, senhas, o `.env`); a senha do admin só na nota local do canvas, fora do git (exceção do `CLAUDE.md`); `git log` sem atribuição a IA.
- [ ] **Limpeza de acessos** (ver a seção 3).
- [ ] **Produção conferida de ponta a ponta**, seguindo o [[checklist-producao]] e, no celular: maioridade, criar conta e confirmar e-mail, catálogo, adicionar à Geladeira, Finalizar pedido, Pagamento confirmado, Meus pedidos, admin (fila, avançar status, estoque), 404.
- [ ] **Licença e identificação**: `LICENSE` presente; responsável e contato da Política de Privacidade corretos ([[termos-privacidade]]).

## 3. Limpeza de tokens e segredos (revogação ~21/12)

Depois do **congelamento de código** (sugerido 21/12, quando não houver mais merges), na ordem:

1. Orchestrator confirma que não há PR de código em aberto e que o último deploy de produção está verde.
2. **Revogar o token temporário do GitHub** (ação do Diego ou do Orchestrator com a credencial dele; ninguém cria nem expõe token novo).
3. **Apagar os segredos temporários da sessão** (arquivos do banco de produção e variáveis de rascunho no diretório da sessão), sem copiar o conteúdo para lugar algum.
4. Conferir no painel da Vercel que **só** as variáveis necessárias existem em Production (sem valores nas notas) e que `CRON_SECRET` segue sensível ([[vercel-projetos-e-cron]]).
5. **Apagar os dados de demonstração** (compromisso da Política de Privacidade, item "Por quanto tempo guardamos"): ao desligar o site, apagar os dados do banco e as contas do Supabase Auth; é decisão e ação do Diego, na ordem em que ele definir, e não antes da entrega de 23/12.
6. Registrar no handoff "token revogado em <data>", sem o valor. Daí em diante, qualquer correção exige novo token e ação explícita do Diego.

## 4. Linha do tempo sugerida

| Dia | Marco |
| --- | --- |
| 16 a 17/12 | PRs abertos mergeados em lote; deploy de produção em dia; origem do frete preenchida; decisões do Diego pedidas (chapéu, backup) |
| 17 a 19/12 | Diego confere as telas; passo do `pnpm audit`; prints no README; correções em PRs pequenos |
| 20/12 | ADRs aceitos; último lote de correções; README com prints fechado |
| **21/12** | **Congelamento de código**; revogação do token; limpeza de segredos; primeiro dump de backup |
| 22/12 | Conferência de produção de ponta a ponta; varredura final de segredos e atribuição; daily e handoff finais |
| **23/12** | **Entrega:** link do site e do repositório; só correção crítica com autorização explícita do Diego |

## 5. Riscos e o que fazer

- **Limite de deploys da Vercel** (100 por dia): merges de código em lote por tema, `ignoreCommand` e reserva de 15 deploys para hotfix; com "rate limited", não mergear até liberar.
- **Conferência visual tardia:** se o Diego só confirmar em 22 ou 23/12, as correções ficam sem tempo de dupla verificação; pedir a conferência até 19/12.
- **Token revogado cedo demais:** um hotfix depois de 21/12 exigirá token novo; por isso o congelamento antes da revogação.
- **Dado do Diego que não chega** (chapéu, origem, backup): cada item tem saída padrão (ícone atual definitivo; frete sem cotação não bloqueia o resto; sem backup pago, dump local), registrada no handoff.
- **Fora do MVP** e fora deste plano: Clube, Favoritos, Busca, Mix & Match, cupom, desktop, e-mails com provedor real ([[mvp-corte]]).
