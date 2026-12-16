---
tags: [handoff]
atualizado: 2026-12-16
---

# Handoff

Sobrescrito pelo Orchestrator ao fim de cada ordem. A próxima conversa começa lendo este arquivo, a daily mais recente ([[2026-12-16]]) e [[licoes-aprendidas]].

## Última ordem: telas 1 a 10, Admin e produção (15/12, noite)

- **Máquina nova (Mac):** repo principal em `~/leguele/lb-data-priv/Código` (branch `main`, só leitura), worktrees irmãos em `~/leguele/`, imagens em `~/leguele/lb-data-priv/Imagens`. Node 22 em `~/.local/node/bin`, Docker no ar (Supabase local). **O dev local (`pnpm dev`, web 3000 e API 3333) roda do worktree `leguele-audit-main`.** O vault do Obsidian é a pasta `docs/` (config em `docs/.obsidian`, não editar).
- **Produção no ar na Vercel:** site `leguele-web.vercel.app` e API `leguele-api.vercel.app` (Hobby, [[vercel-projetos-e-cron]], [[ADR-021-merge-vira-deploy-na-vercel]], [[ADR-022-funcao-serverless-empacotada-com-esbuild]]). Supabase `leguele-beer` (Free, sa-east-1) com catálogo semeado por `db:seed:producao`; **a conta admin não é semeada na nuvem** (o Diego a criou pelo site em 15/12, ADR-014). Produção com **31 migrations** (a `20261216120000`, dos índices, foi aplicada).
- **Telas 1 a 10 do redesign na `main`** (#498 a #506 e o Painel do Admin, #513); correções pedidas pelo Diego: #502 (botão Resumo coberto pelo "Desfazer"), #503 (rótulo de estilo), #507 (laço infinito da cotação de frete na Geladeira). Detalhes em [[2026-12-15]].
- **Admin na `main`:** API de pedidos (#508) e telas Painel (#513), Estoque (#514), Produtos (#515) e Pedidos (#516); **Entrega** com a API (#519) e a tela `/admin/entrega` (#521), no ar em produção ([[admin]], [[acompanhar-pedido]]).
- **Privacidade (#520):** só o CEP digitado vai ao ViaCEP e o frete é calculado no nosso servidor, sem enviar o endereço a serviços de mapas; versão de aceite `2026-12-15` ([[termos-privacidade]]).
- **Dupla verificação, sem o Codex** ([[ADR-023-dupla-verificacao-sem-o-codex]]): gates locais do autor, Reviewer, revisão cruzada de outra disciplina e gates do Orchestrator no resultado do merge. Briefing dos agentes: `~/leguele/BRIEFING-AGENTES.md`.
- **Mergeados em 14 e 15/12:** a lista de PRs está na [[2026-12-14]] e na [[2026-12-15]].
- **Portais do Maestri:** "Leguelé iPhone 390" = localhost (o dev roda do worktree `leguele-audit-main`, branch `main`); "Leguelé Android" = site publicado.
- **Fluxo de pagamento** ([[ADR-024-fluxo-direto-a-pagamento-confirmado]]): "Finalizar pedido" vai direto a "Pagamento confirmado" ([[checkout]], [[pagamento]]).

## Estado em 16/12 à noite (#586 a #600)

- **Daily do dia:** [[2026-12-16]] (a [[2026-12-15]] cobriu até o #583). **Prazo do projeto: 23/12**; congelamento de código em 21/12 ([[plano-de-encerramento]], com o que já foi feito e o que falta por dono e data).
- **Produção (ronda completa do Devops):** API na versão **`1e9bbb8`** (inclui o #598) e site em **`629486c`**; `/health` ok e smoke 4/4. **O #600 entrou depois:** confirmar a `version` de `/health` ao fechar o dia. **31 migrations** aplicadas, nenhuma pendente. Checklist: [[checklist-producao]].
- **Entregas de hoje (#586 a #600):** textos de sabor propostos (#586), limites e custos (#587), roteiro de demonstração (#588, #590), Geladeira sem transação + **carga leve** + CEP (#589), cleanup (#591), auditoria do vault (#592), auditoria LGPD (#593), estimativa de excluir/exportar conta (#594), **texto legal na spec** (#595, **o código não mudou**), `isUniqueViolation` (#596), plano e checklist (#597), logs seguros (#598), material de entrega (#599) e `x-request-id` em 400/413 (#600). Detalhe na [[2026-12-16]].
- **Decisões vetáveis do Orchestrator:** texto legal só na spec (Front implementa em PR de código com `legal-versions.ts` e os 2 testes que fixam datas); retenção "ao encerrar o projeto os dados de demonstração são apagados" é **compromisso do Diego** (não está no ADR-020); excluir/exportar conta fica para depois, com pedido por e-mail e resposta em 15 dias; carga leve e leitura da Geladeira sem transação mantidas.
- **Notas novas:** [[auditoria-lgpd]], [[estimativa-excluir-conta]], [[material-de-entrega]], [[textos-de-sabor-propostos]], [[aceite-adrs-019-e-025]], [[roteiro-de-demonstracao]], [[limites-e-custos-free]].

## Leva de 15/12 a 16/12 (#523 a #583), na `main`

**Status final das telas: código completo** ([[inventario-telas]]). Falta só a **conferência visual do Diego** e os itens dele. O **#529** (índices da fila de pedidos) e os #551 a #570 também entraram: testes da API, runbook de restauração ([[restauracao-do-supabase-passo-a-passo]]), `/health` com a versão, 413 `PAYLOAD_TOO_LARGE`, cabeçalhos e CSP (`unsafe-inline`, vetável na daily) e imagens da home em CSS. **README reescrito (#561).** API e site voltaram a fazer deploy (`f7201fe`, `55abc75`). Os #572 a #583 trouxeram `requestId` nos logs, contagem do cron de expiração, mensagens de validação, teste do fluxo e do duplo clique, README da API, dependências do api (com o `tsx` preso em 4.23.15, ver [[licoes-aprendidas]]) e as notas [[ci-ganhos-de-tempo]] (depende do Diego), [[checklist-producao]], [[auditoria-de-indices]] (sem migration) e [[aceite-adrs-019-e-025]] (**o Diego aceita ou veta os ADRs 019 e 025**). Plano até 23/12: [[plano-de-encerramento]]. Entrou nesta leva: Admin (Painel compacto #523, estados vazios #525, listas do Resumo #537, a11y #540); cliente (editar endereço #538, Dados pessoais #539, esqueletos de carregamento #528 e `c8f84051`, páginas 404, 500 e erro global #541, e-mail longo sem vazar); API (limites por conta e inventário de rotas #524, cobertura #526, log sem query e aviso 401/403/429 #533); dependências (#534); site (metadados, manifest, robots e ícones, `noindex` nas páginas de acesso); Vercel (`ignoreCommand` e política de merges em lote); testes (E2E que compram restauram o estoque); docs (backup #530, observabilidade #531, runbook #535, reconciliação #527, decisões #532, lista de telas #536, inventário). Decisões vetáveis em [[2026-12-15]]. **ADR-025** segue **proposto**, sem mudança.

## Estado

- **Previews só da `main` (#512) e deploy de produção:** funcionaram; a `main` voltou a deployar (web e API OK) depois do limite diário da Vercel ([[vercel-projetos-e-cron]], [[licoes-aprendidas]]).
- **Migrations de produção aplicadas** (Orchestrator, com autorização do Diego): `photo_storage_policies`, `delivery_origin_address` e `orders_queue_indexes` (`20261216120000`); produção com **31 migrations**. A migration vai **antes** do merge do código que depende dela (o Prisma novo contra o banco antigo quebra a cotação do frete).
- **Entrega do admin mergeada** (#519, #521). O E2E da tela restaura `delivery_settings` no `afterAll` ([[licoes-aprendidas]]).
- **Segredos:** token temporário do GitHub e arquivos do banco de produção só no diretório de rascunho da sessão; revogar e apagar quando não houver mais merges.
- **Terminais de agentes** que voltam com `claude --continue` ou depois de `/clear` perdem as aprovações por SHA: reenviar o briefing e reconfirmar ([[licoes-aprendidas]]).
- **Branches locais não publicadas:** `refactor/components-ui-g2` e `wip/leguele-fup3` (obsoletas); `feat/api-buckets-da-foto` (#412 antigo) fechada e preservada.

- **#529 (índices da fila de pedidos) mergeado**, com a migration já aplicada em produção.
- **`pnpm audit` no CI:** a porta (`scripts/audit-gate.mjs`, exceções em `.github/audit-excecoes.json`) está na `main`; **falta só o passo no workflow**, que exige escopo `workflow`: o Diego cria pela interface do GitHub, [[pnpm-audit-no-ci-passo-a-passo]].

## Próximo

0. **Diego confere as telas** (ordem dele) depois dos itens abaixo.
1. Diego preenche a origem do frete em `/admin/entrega`; depois conferir uma cotação de frete em produção.
2. Diego cria o passo do `pnpm audit` no workflow ([[pnpm-audit-no-ci-passo-a-passo]]) e segue a rotina mensal de auditoria ([[auditoria-de-dependencias]]).
4. Telas novas só depois de o Diego validar as existentes; spec nova só quando o Front ou o Back pedirem.
5. Limpeza final: revogar o token do GitHub e apagar os segredos temporários.

## Pendências do Diego

- **Aceitar ou vetar** o ADR-019 e o ADR-025 ([[aceite-adrs-019-e-025]]); **aprovar os textos de sabor** ([[textos-de-sabor-propostos]]); **aprovar o texto legal** da [[termos-privacidade]] e a retenção, e decidir excluir/exportar conta para depois ([[auditoria-lgpd]]).

- **Preencher a origem do frete em `/admin/entrega`**; olhar as telas; aceitar os plugins do Obsidian na primeira abertura.
- **Conferir as telas** (código completo). **Criar o passo do `pnpm audit` no workflow** pela interface do GitHub ([[pnpm-audit-no-ci-passo-a-passo]]).
- **Chapéu do avatar** (imagem da marca) e **backup** (plano, onde guardar os dumps, cadência), em [[decisoes-pendentes-conta-enderecos]] e [[backup-e-restauracao-supabase]].
- Fotos dos rótulos de marcas de terceiros (LB-124), quando tiver.

## Regras permanentes (da ordem do redesign, seguem valendo)

- Cada PR em worktree próprio a partir da `origin/main`; PR que é base de outro não apaga a branch no merge (lição do #483, [[licoes-aprendidas]]); sem atribuição a IA; `git push origin <branch>`, nunca `git push HEAD`.
- Texto legal (`legal.ts`, Termos, Privacidade, Entregas) **intocado**, salvo ordem do Diego (a frase do ViaCEP entrou no #520); as pendências legais estão no fim de [[checklist-specs-vs-design]].
- O stash `obsidian` e `docs/.obsidian` são do Diego; nunca adicionar.
- Cabeçalho e barra: aguardar as variações do GPT para qualquer ajuste visual novo.

## Redesign das telas (28/11 a 1/12), ainda vigente

- **Specs:** as 17 telas e o layout da loja estão na `main` ([[layout-loja]], [[home-topo]], [[destaques-home]], [[produto]], [[geladeira]], [[checkout]], [[catalogo]], [[cadastro-login]], [[maioridade-entrada]], [[conta]], [[enderecos-entrega]], [[recuperacao-senha]], [[termos-privacidade]], [[admin]]), mais as notas do Diego de 1/12 (PRs #455 a #462). **A nota do Diego vale sobre o design do GPT** onde conflitam.
- **Navegação decidida em 1/12:** barra flutuante em pílula com 3 abas (Início, Produtos, Geladeira com contador no selo), sem "Finalizar pedido"; cabeçalho com perfil de contorno lima à esquerda, logo menor e **sem ícone da Geladeira** (o `header_variacao_a.png` só vale pela navegação). Fluxo: adicionar produto → Geladeira → Resumo → Finalizar compra → pagar.
- **Fase 2 liberada só para:** Resumo da Geladeira, "Pagamento confirmado" ([[pagamento]], [[pedidos-cliente]]), Conta rica ([[conta]]), Meus pedidos e Detalhe do pedido ([[acompanhar-pedido]]). O resto da Fase 2 (cartão com "Voltar" etc.) segue sem spec.
- **Pagamento simulado:** nenhum valor é cobrado nem dado de cartão existe (sem "final 1234"); o pedido vira "Pago" pela rota do cliente (posse 404; Pago = 200 idempotente; outros status e vencido = 409), já na API (#465).
- **Código:** as telas 1 a 10 do redesign estão na `main` (Produto #479, ícones #480, Catálogo #481, herói #490 e Checkbox #491 foram mergeados em 15/12 por ordem do Diego, "pode dar merge"; ver [[2026-12-15]] e [[lista-telas-redesign]], cujo "Estado em 1/12" é histórico). A conferência visual das telas segue com o Diego.

## Próximo (da ordem do redesign)

1. Front: as telas 1 a 10 e o Admin (Painel, Estoque, Produtos, Pedidos e Entrega) já estão na `main`. O resto da [[lista-telas-redesign]] só avança depois de o Diego conferir as telas existentes.
2. Spec: specs novas quando o Front ou o Back pedirem; reconciliar o que divergir da implementação.
3. Orchestrator: daily de cada dia e lições do dia; Notion e issues.
Confirmar com o Diego a ordem das telas restantes antes de abrir telas novas.

## Pendências antigas do Diego (seguem abertas)

- **Texto legal** (Termos item 3, Privacidade item 1 (o trecho de CEP e mapas foi resolvido no #520), "Retirada" nos Termos/Entregas, "R$ 150" fixo em Entregas).
- **Logo e arte** (logo do cabeçalho e arte de acesso).
- **Piso de 9 px** de fonte (regra de tamanho mínimo).
- **Moldura da Geladeira** (arte e proporção).
- Demais itens do cartão "Decisões pendentes" do canvas (provedor de e-mail, Geoapify, LB-8, itens 20 e 21).
