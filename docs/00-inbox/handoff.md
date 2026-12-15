---
tags: [handoff]
atualizado: 2026-12-15
---

# Handoff

Sobrescrito pelo Orchestrator ao fim de cada ordem. A próxima conversa começa lendo este arquivo, a daily mais recente ([[2026-12-15]]) e [[licoes-aprendidas]].

## Última ordem: telas 1 a 10, Admin e produção (15/12, noite)

- **Máquina nova (Mac):** repo principal em `~/leguele/lb-data-priv/Código` (branch `main`, só leitura), worktrees irmãos em `~/leguele/`, imagens em `~/leguele/lb-data-priv/Imagens`. Node 22 em `~/.local/node/bin`, Docker no ar (Supabase local). **O dev local (`pnpm dev`, web 3000 e API 3333) roda do worktree `leguele-audit-main`.** O vault do Obsidian é a pasta `docs/` (config em `docs/.obsidian`, não editar).
- **Produção no ar na Vercel:** site `leguele-web.vercel.app` e API `leguele-api.vercel.app` (Hobby, [[vercel-projetos-e-cron]], [[ADR-021-merge-vira-deploy-na-vercel]], [[ADR-022-funcao-serverless-empacotada-com-esbuild]]). Supabase `leguele-beer` (Free, sa-east-1) com catálogo semeado por `db:seed:producao`; **a conta admin não é semeada na nuvem** (o Diego cria pelo site, ADR-014).
- **Telas 1 a 10 do redesign na `main`** (#498 a #506 e o Painel do Admin, #513); correções pedidas pelo Diego: #502 (botão Resumo coberto pelo "Desfazer"), #503 (rótulo de estilo), #507 (laço infinito da cotação de frete na Geladeira). Detalhes em [[2026-12-15]].
- **Admin na `main`:** API de pedidos (#508) e telas Painel (#513), Estoque (#514), Produtos (#515) e Pedidos (#516) ([[admin]], [[acompanhar-pedido]]).
- **Dupla verificação, sem o Codex** ([[ADR-023-dupla-verificacao-sem-o-codex]]): gates locais do autor, Reviewer, revisão cruzada de outra disciplina e gates do Orchestrator no resultado do merge. Briefing dos agentes: `~/leguele/BRIEFING-AGENTES.md`.
- **Fluxo de pagamento** ([[ADR-024-fluxo-direto-a-pagamento-confirmado]]): "Finalizar pedido" vai direto a "Pagamento confirmado" ([[checkout]], [[pagamento]]).

## Estado

- **Previews só da `main` (#512):** branch de PR não gera deploy; ver [[licoes-aprendidas]] (limite do plano Hobby).
- **Deploy de produção bloqueado até o limite de deploys da Vercel liberar** (efeito dos previews de branch antes do #512). Não forçar redeploys.
- **API de Entrega do admin (PR 2) pronta e revisada** (Reviewer e revisão cruzada aprovaram o SHA `caa04ef7`), em `~/leguele/leguele-b2-entrega-admin`, branch `feat/api-admin-entrega`, **não publicada**. Só sobe depois das migrations de produção abaixo; qualquer commit novo exige as duas revisões de novo.
- **Migrations de produção aguardando o Diego** (ação dele, política de autonomia item 5): `20261201140000` (fotos das cervejas, #496: 2 buckets, schema `app_guard`, 4 políticas) e `20261215120000_delivery_origin_address` (5 colunas anuláveis em `delivery_settings`, só aditiva). Produção tem 28 migrations aplicadas. A migration vai **antes** do merge do código que depende dela (o Prisma novo contra o banco antigo quebra a cotação do frete). Antes das fotos, a API de produção precisa de `SUPABASE_URL` e `SUPABASE_ANON_KEY` (ver `apps/api/README.md`) e depois conferir com as 2 queries do README.
- **Segredos:** token temporário do GitHub e arquivos do banco de produção só no diretório de rascunho da sessão; revogar e apagar quando não houver mais merges.
- **Terminais de agentes** que voltam com `claude --continue` ou depois de `/clear` perdem as aprovações por SHA: reenviar o briefing e reconfirmar ([[licoes-aprendidas]]).
- **Branches locais não publicadas:** `refactor/components-ui-g2` e `wip/leguele-fup3` (obsoletas); `feat/api-buckets-da-foto` (#412 antigo) fechada e preservada.

## Próximo

1. Diego libera as migrations de produção; então o Orchestrator manda publicar a API de Entrega (revisões de novo se mudar o commit) e a tela de Entrega do admin.
2. Quando o limite de deploys liberar, conferir o deploy de produção da `main`.
3. Telas novas só depois de o Diego validar as existentes; spec nova só quando o Front ou o Back pedirem.
4. Limpeza final: revogar o token do GitHub e apagar os segredos temporários.

## Pendências do Diego

- Liberar as migrations de produção (acima); olhar as telas; criar a conta admin pelo site; aceitar os plugins do Obsidian na primeira abertura.
- Política de Privacidade cita "serviços de mapas" (texto legal, decisão dele).
- Fotos dos rótulos de marcas de terceiros (LB-124), quando tiver.

## Regras permanentes (da ordem do redesign, seguem valendo)

- Cada PR em worktree próprio a partir da `origin/main`; PR que é base de outro não apaga a branch no merge (lição do #483, [[licoes-aprendidas]]); sem atribuição a IA; `git push origin <branch>`, nunca `git push HEAD`.
- Texto legal (`legal.ts`, Termos, Privacidade, Entregas) **intocado**; as pendências legais estão no fim de [[checklist-specs-vs-design]].
- O stash `obsidian` e `docs/.obsidian` são do Diego; nunca adicionar.
- Cabeçalho e barra: aguardar as variações do GPT para qualquer ajuste visual novo.

## Redesign das telas (28/11 a 1/12), ainda vigente

- **Specs:** as 17 telas e o layout da loja estão na `main` ([[layout-loja]], [[home-topo]], [[destaques-home]], [[produto]], [[geladeira]], [[checkout]], [[catalogo]], [[cadastro-login]], [[maioridade-entrada]], [[conta]], [[enderecos-entrega]], [[recuperacao-senha]], [[termos-privacidade]], [[admin]]), mais as notas do Diego de 1/12 (PRs #455 a #462). **A nota do Diego vale sobre o design do GPT** onde conflitam.
- **Navegação decidida em 1/12:** barra flutuante em pílula com 3 abas (Início, Produtos, Geladeira com contador no selo), sem "Finalizar pedido"; cabeçalho com perfil de contorno lima à esquerda, logo menor e **sem ícone da Geladeira** (o `header_variacao_a.png` só vale pela navegação). Fluxo: adicionar produto → Geladeira → Resumo → Finalizar compra → pagar.
- **Fase 2 liberada só para:** Resumo da Geladeira, "Pagamento confirmado" ([[pagamento]], [[pedidos-cliente]]), Conta rica ([[conta]]), Meus pedidos e Detalhe do pedido ([[acompanhar-pedido]]). O resto da Fase 2 (cartão com "Voltar" etc.) segue sem spec.
- **Pagamento simulado:** nenhum valor é cobrado nem dado de cartão existe (sem "final 1234"); o pedido vira "Pago" pela rota do cliente (posse 404; Pago = 200 idempotente; outros status e vencido = 409), já na API (#465).
- **Código:** ver "Estado em 1/12" em [[lista-telas-redesign]] (de 1/12; Finalizar pedido e Pagamento confirmado já estão na `main`; Produto, ícones e Catálogo aguardam o Diego nos PRs #479 a #481); as demais telas redesenhadas seguem a lista de lá.

## Próximo (da ordem do redesign, continua depois de o Diego validar as telas)

1. Front: seguir a lista de [[lista-telas-redesign]]. Já estão na `main` Finalizar pedido e Pagamento confirmado (#476 e #478); a tela nova de Produto (#479), os ícones (#480) e o Catálogo (#481) aguardam o Diego; faltam Conta rica, Meus pedidos, Detalhe e as demais, só depois de o Diego validar as existentes.
2. Spec: specs novas quando o Front ou o Back pedirem; reconciliar o que divergir da implementação.
3. Orchestrator: daily de cada dia e lições do dia (as de 30/11 e 1/12 já existem); Notion e issues.
Confirmar com o Diego a ordem das telas restantes (Catálogo e Início contra a lista do redesign) antes de abrir telas novas.

## Pendências antigas do Diego (seguem abertas)

- **Texto legal** (Termos item 3, Privacidade item 1, "Retirada" nos Termos/Entregas, "R$ 150" fixo em Entregas).
- **Logo e arte** (logo do cabeçalho e arte de acesso).
- **Piso de 9 px** de fonte (regra de tamanho mínimo).
- **Moldura da Geladeira** (arte e proporção).
- Demais itens do cartão "Decisões pendentes" do canvas (provedor de e-mail, Geoapify, LB-8, itens 20 e 21).
