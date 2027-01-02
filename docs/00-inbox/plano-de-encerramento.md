---
tipo: plano
atualizado: 2027-01-01
prazo: 2026-12-23
tags:
  - inbox
---

# Plano de encerramento · cronograma original de dezembro

> [!warning] Replanejamento em 01/01/2027
> O prazo de 23/12 passou. Nenhuma nova data foi combinada. A sequência vigente está em [[handoff]]. Concluir as telas liberadas, conferir com Diego, corrigir, revisar materiais, pendências técnicas e operação, então verificar a entrega. Cruzar esta lista com [[inventario-git-2027-01-01]] antes de repetir uma tarefa. Os registros de deploy e banco abaixo são históricos.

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
| [x] **README reescrito** (#561) e com **5 capturas de tela** do site publicado | seção 2 | `c8ea56d2`, `4653aa7a` (24/12) |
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
| 20/12 | Spec | Aceite dos ADRs aplicado (só o campo `status`); mapa, glossário, daily e handoff em dia; ~~prints no README~~ (**feito em 24/12**, `4653aa7a`) |
| 20/12 | Orchestrator | Revisão de **segredos e atribuição** no repositório e nas notas (varredura) |
| **21/12** | Orchestrator | **Congelamento de código:** nenhum PR de código aberto; último deploy verde; **1º dump** de backup (com a decisão do Diego) |
| **21/12** | Diego (ou Orchestrator com a credencial dele) | **Revogar o token do GitHub**; apagar segredos temporários da sessão (seção 3) |
| 22/12 | Orchestrator, Devops e Reviewer | **Produção de ponta a ponta** no celular pelo [[roteiro-de-demonstracao]] e pelo [[checklist-producao]]; daily e handoff finais |
| **23/12** | Diego | **Entrega:** link do site e do repositório; correção só crítica, com autorização dele |
| Depois de 23/12 | Diego | **Apagar os dados de demonstração** ao desligar o site (Política de Privacidade) |

## 0.2. Situação em 24/12: o prazo de 23/12 passou

> [!warning] Prazo vencido
> De 17 a 23/12 **não houve commit na `main`** (o último é `9b49b51b`, de 16/12) nem daily; a banda ficou sem despachar trabalho (lição de 24/12 em [[licoes-aprendidas]]). O que depende de PR ficou **como estava em 16/12**. O que depende de ação fora do repositório (painel, conta, decisão) **não tem registro aqui**: a coluna diz "sem registro", o que **não** quer dizer que não foi feito; o dono confirma. Em 24/12 também ocorreu o incidente do Supabase pausado ([[2026-12-24]], [[runbook-de-incidentes]] seção 3.1).

| Prazo | Dono | Item | Situação em 24/12 | Ainda é do Diego? |
| --- | --- | --- | --- | --- |
| 17/12 | Diego | Origem do frete em `/admin/entrega` | Sem registro; conferir se a cotação de frete em produção devolve valor | **Sim** |
| 17/12 | Orchestrator e Devops | Conferir Ready e `/health`; smoke | Feito em 16/12 e refeito em 24/12 (API `9b49b51`, site `9d7312e`); **ficou 8 dias sem ronda** e o banco pausou sem ninguém ver | Não |
| 17/12 | Spec e Front | PR do **texto legal** (`legal.ts`, `legal-versions.ts`, 2 testes) | **Atrasado, feito em 24/12**: #611 (`fab8ca63`) aplicou o texto de 16/12 e a versão de aceite 2026-12-15 | Só o que sobra das pendências antigas ("Retirada", "R$ 150" fixo) |
| 18/12 | Diego | **Backup:** plano, onde guardar, cadência | Sem registro; **sem 1º dump**. O incidente de 24/12 foi resolvido pelo painel, mas só porque o projeto ainda era restaurável | **Sim** |
| 18/12 | Diego | **Aceitar ou vetar** o ADR-019 e o ADR-025 | Os dois seguem `proposto` na `main`; texto pronto em [[aceite-adrs-019-e-025]] | **Sim** |
| 19/12 | Diego | **Conferência visual** das telas; chapéu do avatar; pendências antigas | Sem registro de lista de ajustes | **Sim** |
| 19/12 | Diego | Passo do `pnpm audit` no workflow ([[pnpm-audit-no-ci-passo-a-passo]]) | Sem registro; o token de push segue sem o escopo `workflow` | **Sim** |
| 19 a 21/12 | Front e Back | Correções da conferência visual | **Vencido**: sem PR (nenhuma lista de ajustes chegou) | Depende da conferência dele |
| 20/12 | Spec | Aceite dos ADRs aplicado; mapa, glossário, daily e handoff; prints no README | **Vencido**: ADRs ainda `proposto`; prints do README já entraram (`4653aa7a`, 24/12); mapa e daily atualizados em 24/12, o handoff segue de 16/12 | Depende do aceite dele |
| 20/12 | Orchestrator | Varredura de segredos e atribuição | Sem registro | Não |
| 21/12 | Orchestrator | Congelamento de código; 1º dump | **Vencido**: não houve congelamento formal nem dump | O dump depende da decisão de backup dele |
| 21/12 | Diego ou Orchestrator | **Revogar o token do GitHub**; apagar segredos temporários | **Sem registro de revogação:** tratar o token como **ainda ativo** até alguém confirmar | **Sim** |
| 22/12 | Orchestrator, Devops, Reviewer | Conferência de produção de ponta a ponta pelo [[roteiro-de-demonstracao]] | **Vencido**; só a ronda de 24/12 (smoke e `/health`) foi feita | Não |
| 23/12 | Diego | **Entrega:** link do site e do repositório | **Vencida**: definir novo prazo | **Sim** |
| Depois | Diego | Apagar os dados de demonstração ao desligar o site | Pendente | **Sim** |

**O que ainda é do Diego (resumo para decidir):** origem do frete; backup (plano e 1º dump); aceite ou veto do ADR-019 e do ADR-025; conferência visual (e o chapéu do avatar); pendências antigas do handoff (o texto legal de Termos 3 e Privacidade 1 já entrou no #611); passo do `pnpm audit` no workflow; revogar o token do GitHub; novo prazo de entrega; apagar os dados de demonstração. Nada disso foi decidido por outro agente.

**Novo cronograma:** o Diego define a data de entrega; a banda refaz as datas da seção 4 a partir dela e **volta às rondas de 30 minutos** (smoke com banco, CI da `main`, painel da Vercel).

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
| 8 | **Pendências antigas do Diego** (handoff): texto legal (Termos item 3 e Privacidade item 1 **feitos no #611**; sobram "Retirada", "R$ 150" fixo), logo e arte, piso de 9 px, moldura da Geladeira, fotos de rótulos de terceiros (LB-124) | Diego | até 19/12 | Cada uma decidida ou registrada como "fica como está" no handoff; texto legal só muda por ordem dele ([[checklist-specs-vs-design]]) |
| 9 | **Correções da conferência visual** | Front (e Back se tocar API) | 19 a 21/12 | PRs pequenos, dupla verificação, em lote por tema ([[vercel-projetos-e-cron]], orçamento de deploys) |

## 2. Checklist de entrega de portfólio

- [x] **README reescrito** (#561, `c8ea56d2`, 16/12): site no ar (`leguele-web.vercel.app`), aviso sem fins lucrativos, funcionalidades na `main` e 5 passos para rodar. **Prints:** 5 capturas do site publicado entraram em 24/12 (`4653aa7a`: Início, Boas-vindas, Catálogo, Produto, Geladeira, em `docs/assets/`); **falta**, se couber, Finalizar pedido, Pagamento confirmado, Conta e Admin, um GIF do fluxo de compra e links para os ADRs.
- [x] **Aviso de projeto sem fins lucrativos no que já está no ar** ([[ADR-020-aviso-de-portfolio-no-pagamento]]): o README, o aviso de "Finalizar pedido" e "Pagamento confirmado" e as descrições de metadados ([[identidade-visual]], "Metadados") já dizem que **nenhum pagamento é real**. Nada de marca nova.
- [ ] **Aviso de portfólio nos Termos** (item 1, "projeto de portfólio, sem fins lucrativos... pagamento apenas visual"): a spec está pronta no #595 e **só vale quando o Front a implementar** (PR de código) e esse PR mergear.
- [ ] **ADRs**: todos `aceito` ou `substituído` (itens 6 acima), com o índice em [[mapa-do-projeto]] conferido.
- [ ] **Docs em dia**: daily e handoff do último dia, [[lista-telas-redesign]], [[inventario-telas]] e as specs com `status: pronto` ([[mapa-do-projeto]] linka todas as notas novas).
- [ ] **Sem segredo no repositório nem nas notas**: varredura final (chaves, URLs de banco, senhas, o `.env`); a senha do admin só na nota local do canvas, fora do git (exceção do `CLAUDE.md`); `git log` sem atribuição a IA.
- [ ] **Limpeza de acessos** (ver a seção 3).
- [ ] **Produção conferida de ponta a ponta**, seguindo o [[checklist-producao]] e, no celular: maioridade, criar conta e confirmar e-mail, catálogo, adicionar à Geladeira, Finalizar pedido, Pagamento confirmado, Meus pedidos, admin (fila, avançar status, estoque), 404.
- [ ] **Dados de demonstração apagados ao encerrar o projeto** (compromisso da Política de Privacidade; **decisão final do Diego**, item 5 da política de autonomia: ação irreversível). Duas saídas: **(a)** apagar os dados e deixar o projeto no ar: contas em Authentication > Users e as tabelas (`orders` antes de `profiles`, por causa do `Restrict`; roteiro por conta em [[runbook-de-incidentes]], seção 6); **(b)** **excluir** o projeto Supabase `leguele-beer` (apaga banco, Auth e arquivos de uma vez; **irreversível**). **Pausar não vale como exclusão:** os dados continuam lá e o projeto ainda é restaurável (runbook 3.1). Em qualquer caso, apagar também os **dumps de backup** guardados fora do repositório ([[backup-e-restauracao-supabase]]) e, se o site sair do ar, tirar do README o link "Veja no ar". Critério de pronto: o Diego registra no handoff "dados apagados em <data>", sem listar nomes.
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
| 20/12 | ADRs aceitos; último lote de correções; README com prints (5 capturas já na `main` em 24/12) |
| **21/12** | **Congelamento de código**; revogação do token; limpeza de segredos; primeiro dump de backup |
| 22/12 | Conferência de produção de ponta a ponta; varredura final de segredos e atribuição; daily e handoff finais |
| **23/12** | **Entrega:** link do site e do repositório; só correção crítica com autorização explícita do Diego |

## 5. Riscos e o que fazer

- **Limite de deploys da Vercel** (100 por dia): merges de código em lote por tema, `ignoreCommand` e reserva de 15 deploys para hotfix; com "rate limited", não mergear até liberar.
- **Conferência visual tardia:** se o Diego só confirmar em 22 ou 23/12, as correções ficam sem tempo de dupla verificação; pedir a conferência até 19/12.
- **Token revogado cedo demais:** um hotfix depois de 21/12 exigirá token novo; por isso o congelamento antes da revogação.
- **Dado do Diego que não chega** (chapéu, origem, backup): cada item tem saída padrão (ícone atual definitivo; frete sem cotação não bloqueia o resto; sem backup pago, dump local), registrada no handoff.
- **Fora do MVP** e fora deste plano: Clube, Favoritos, Busca, Mix & Match, cupom, desktop, e-mails com provedor real ([[mvp-corte]]).
