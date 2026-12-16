---
tipo: plano
atualizado: 2026-12-16
prazo: 2026-12-23
tags:
  - inbox
---

# Plano de encerramento (prazo: 23/12/2026)

Do que falta para o projeto estar **finalizado** como peça de portfólio. Proposta do Spec, vetável pelo Orchestrator e pelo Diego. Estado de partida em 16/12: código das telas completo ([[inventario-telas]]), produção no ar na Vercel e no Supabase com 31 migrations ([[vercel-projetos-e-cron]]), README já reescrito (#561), API e site de novo fazendo deploy (`f7201fe`, `55abc75`), `/health` com a versão no ar, cabeçalhos de segurança e CSP no site (#562 a #570) e roteiro de restauração ensaiado ([[restauracao-do-supabase-passo-a-passo]]), restando o que está abaixo. Os termos e a regra de merge seguem o `CLAUDE.md`; os prazos intermediários são sugestão.

## 1. O que falta para "finalizado"

| # | Item | Dono | Quando | Critério de pronto |
| --- | --- | --- | --- | --- |
| 1 | **Conferência visual das telas** (ordem do Diego: "só aí ele verifica") | Diego | 17 a 19/12 | Lista de ajustes em 1 mensagem; cada ajuste vira PR do Front |
| 2 | **Origem do frete** preenchida em `/admin/entrega` | Diego | 17/12 | Uma cotação de frete em produção devolve valor (Orchestrator confere) |
| 3 | **Chapéu de lúpulo do avatar** ([[decisoes-pendentes-conta-enderecos]], ponto 7) | Diego entrega a imagem; Front aplica | até 19/12 | Imagem da marca na Conta; se não vier, o ícone atual passa a ser definitivo e a spec [[conta]] muda |
| 4 | **Backup** ([[backup-e-restauracao-supabase]]): plano pago ou não, onde guardar os dumps, cadência | Diego decide; Orchestrator executa | decisão até 18/12; 1º dump antes do congelamento | 1 dump restaurável guardado fora do repositório e fora de qualquer nota |
| 5 | **Passo do `pnpm audit` no workflow** ([[pnpm-audit-no-ci-passo-a-passo]]; na mesma edição do workflow cabe a proposta [[ci-ganhos-de-tempo]], opcional) | Diego (interface do GitHub, escopo `workflow`) | até 19/12 | CI roda a porta `scripts/audit-gate.mjs` e falha fechado; exceção de `minimatch` vale até 2027-01-15 ([[auditoria-de-dependencias]]) |
| 6 | **ADRs propostos viram aceitos** (texto pronto em [[aceite-adrs-019-e-025]], o Diego responde "aceito" ou "veto"): [[ADR-025-limites-de-requisicao-em-memoria-por-instancia]] e [[ADR-019-criacao-do-pedido-serializada-por-cliente]] (proposto desde 16/11) | Orchestrator, com o Back | até 20/12 | Só o campo de status muda; nenhum texto aceito é editado |
| 7 | **Deploy de produção da `main` em dia** depois do limite de 100 deploys da Vercel | Devops e Orchestrator | 17/12, e de novo no congelamento | Site e API em produção no commit mais recente da `main` (`/live` e `/health` 200; Logs sem `error` novo em 10 minutos), sem forçar redeploys em cascata ([[observabilidade-producao]]) |
| 8 | **Pendências antigas do Diego** (handoff): texto legal (Termos item 3, Privacidade item 1, "Retirada", "R$ 150" fixo), logo e arte, piso de 9 px, moldura da Geladeira, fotos de rótulos de terceiros (LB-124) | Diego | até 19/12 | Cada uma decidida ou registrada como "fica como está" no handoff; texto legal só muda por ordem dele ([[checklist-specs-vs-design]]) |
| 9 | **Correções da conferência visual** | Front (e Back se tocar API) | 19 a 21/12 | PRs pequenos, dupla verificação, em lote por tema ([[vercel-projetos-e-cron]], orçamento de deploys) |

## 2. Checklist de entrega de portfólio

- [x] **README reescrito** (#561, `c8ea56d2`, 16/12): site no ar (`leguele-web.vercel.app`), aviso sem fins lucrativos, funcionalidades na `main` e 5 passos para rodar. **Falta só:** **prints** (celular, 390 px: Início, Catálogo, Produto, Geladeira, Finalizar pedido, Pagamento confirmado, Conta, Admin) e, se couber, um GIF do fluxo de compra; links para os ADRs. Dono: Front ou Devops captura pelo portal "Leguelé iPhone 390" ou pelo site publicado; Spec insere no README; o Orchestrator confere.
- [ ] **Nota de projeto sem fins lucrativos** ([[ADR-020-aviso-de-portfolio-no-pagamento]]): o README, o rodapé e "Pagamento confirmado" dizem que **nenhum pagamento é real**; as descrições de metadados também ([[identidade-visual]], "Metadados"). Nada de marca nova.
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
