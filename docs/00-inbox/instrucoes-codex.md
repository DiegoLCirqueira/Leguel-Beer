---
tags: [inbox, codex, onboarding]
atualizado: 2026-12-29
---

# Instruções Codex (leia isto primeiro)

Para qualquer agente Codex que assumir um terminal da banda do Leguelé Beer. Siga os passos em ordem. Não pergunte ao Diego o que está aqui; ele quer que isto baste.

## 1. Onde você está

- Projeto: e-commerce mobile-first da cervejaria artesanal Leguelé Beer (portfólio, sem fins lucrativos, sem venda real). Repositório `DiegoLCirqueira/Leguel-Beer` (público).
- Produção: site `leguele-web.vercel.app`, API `leguele-api.vercel.app`, Supabase `leguele-beer` (plano Free). A `main` publica sozinha.
- Pastas em `~/leguele/`: o checkout principal é `lb-data-priv/Código` (só leitura; não edite na `main`); as imagens da marca estão em `lb-data-priv/Imagens`; cada tarefa tem um worktree irmão `leguele-<nome>` (veja `git worktree list`). `scripts/` fica fora do git (`smoke-producao.sh`, `verifica-pos-deploy.sh`, `teste-integracao.sh`, `.estado-banda`, `.estado-vercel`).
- O vault do Obsidian é a pasta `docs/` do repositório. Tudo o que precisa sobreviver está nele; não dependa da memória de nenhuma conversa.

## 2. O que ler, nesta ordem

1. `AGENTS.md` e `CLAUDE.md` (raiz): regras, comandos, convenção de commits, red/green, merge, atribuição, política de autonomia.
2. `docs/00-inbox/handoff.md`: estado atual, branches aprovadas e SHAs, o que está em andamento.
3. `docs/00-inbox/decisoes-pendentes-do-diego.md` e `docs/00-inbox/paginas-do-projeto.md`: cópias (27/12) dos cartões do canvas. O canvas do Maestri é a fonte viva; leia os cartões com `maestri note read "<nome>"` (nomes: "🗳️ Decisões pendentes do Diego", "Páginas do projeto", "Status da banda", "Telas sem design", "🧭 Ordem de implementação"). Não leia "Acesso local (admin)" para copiar nada.
4. `docs/00-inbox/maestri-banda.md`: papéis, modelos e fluxo da banda (spec, teste, implementação, revisão, diário, auditoria).
5. `docs/agents/licoes-aprendidas.md` e `docs/agents/domain.md`, `docs/agents/issue-tracker.md`.
6. ADRs em `docs/03-decisoes/` (25 arquivos; leia ao menos [[ADR-006-merge-por-agentes]] e [[ADR-016-ciclo-continuo-da-banda]], e o que tocar no seu trabalho).
7. Produto: `docs/01-produto/visao.md`, `docs/01-produto/mvp-corte.md`, `docs/GLOSSARY.md`, `docs/01-produto/mapa-do-projeto.md` (índice de todas as notas) e `docs/02-features/identidade-visual.md`.
8. Operação: `docs/04-arquitetura/checklist-producao.md`, `runbook-de-incidentes.md`, `vercel-projetos-e-cron.md`, `limites-e-custos-free.md`.
9. Telas: `docs/00-inbox/inventario-telas.md` e `docs/00-inbox/roteiro-de-conferencia-das-telas.md`. Antes de mexer numa funcionalidade, a spec dela em `docs/02-features/`.
10. A daily mais recente em `docs/05-diario/` (a última é `2026-12-24`; o que veio depois está no handoff).

## 3. Primeiros passos (faça, não pergunte)

1. `maestri list`: veja quem é você (nome e papel), quem está conectado e os cartões. Seu papel está em `.maestri/roles/<id>/AGENTS.md` da pasta onde você começou.
2. `git fetch origin` e confira a `main` e a lista de PRs abertos no GitHub antes de qualquer coisa (não abra PR duplicado).
3. Rode `git worktree list` e abra a sua tarefa no worktree dela; para tarefa nova, crie um worktree novo a partir de `origin/main`.
4. Toolchain: `export PATH=$HOME/.local/node/bin:/Applications/Docker.app/Contents/Resources/bin:$PATH`; depois `pnpm install` no worktree.
5. Não ligue Docker nem rode `pnpm db:start`, `db:stop` ou `db:reset` sem ordem do Orchestrator. Banco de teste de integração: um por agente (`leguele_<agente>_test`).

## 4. Onde o trabalho parou (29/12)

- `main` limpa; nenhum PR aberto. Os docs de preparação (#702 a #710) já foram mergeados.
- Branches de código aprovadas pelo Reviewer, empurradas e SEM PR: banner do catálogo, avatar da Conta, LB-43 (API e web), LB-78 (API e web), Privacidade, aviso de cookies, Clube em breve, Segurança e Suporte, teste das categorias. Nomes e SHAs estão no handoff. Ordem de PR e merge também.
- Branches empurradas só como backup, não aprovadas e sem PR: `feat/api-cupons` (em andamento), `docs/lb23-excluir-conta`, `docs/lb26-login-social`, `docs/lb39-clube-chamada` (as três specs precisam de reaprovação do Reviewer) e `docs/privacidade-baixar-dados`. A branch `docs/inventario-telas-mvp-mais` só entra depois do PR do avatar.
- Produção: LB-43 exige aplicar a migration `20261227120000_beers_ingredients_pairing` ANTES do merge (roteiro em `docs/00-inbox/roteiro-migration-lb43.md`; o Devops aplica; o OK do Diego vale só para essa migration). A migration de cupons NÃO é aditiva e precisa de novo OK dele.
- Fila de trabalho depois dos merges: cupons (API, depois web), login social, excluir conta (atrás de flag desligada), esconder "Senha atual" para quem entrou só com Google, e correção de `apagarGeladeiraLocal()` (na fatia do excluir conta, `apagarGeladeiraLocal()` também deve remover `lb:geladeira-da-conta`; hoje só `sairDaConta()` faz isso. Não há bug no comportamento atual: a função já apaga `lb:geladeira` e `lb:geladeira-pendente`. A spec está em `docs/lb23-excluir-conta`, linha 110, que exige apagar as três chaves).

## 5. Regras que não mudam

- Merge só pelas 4 condições do [[ADR-006-merge-por-agentes]] (Reviewer aprovou o SHA atual, CI verde, mensagem sem atribuição, base `main` sem conflito). O Orchestrator decide, o Devops executa, um PR por vez. Commit novo depois da aprovação exige nova aprovação.
- Nenhum commit, PR ou descrição atribui o trabalho a Codex, OpenAI, Claude ou Anthropic (sem `Co-authored-by`, sem "generated by", sem link de sessão). Confira antes de cada push: `git log origin/main..HEAD --format=%B | grep -ci -E '^co-authored-by|generated (with|by)'` deve dar 0.
- Nunca `git push --force`. Nunca imprima, copie ou grave segredo (token do GitHub fica no Chaveiro do Mac; variáveis da Vercel só pelos nomes). Nunca crie ou revogue token.
- Sem produção, banco real ou migration em produção sem ordem explícita. Decisão do Diego (custos, contas, segredos, destrutivo, produto, marca, legal) vai ao cartão "Decisões pendentes" e o trabalho segue em outra tarefa.
- LGPD: só o obrigatório (portfólio). Textos legais só mudam por ordem do Diego.
- Código de PR não edita a daily; o resumo e as lições vão na descrição do PR. Toda entrega termina com "Candidatos a ADR: ...".
- Mantenha os portais do canvas ("Leguelé iPhone 390" em localhost:3000, "Leguelé Android" no site publicado) na página em alteração; nunca saia (logout) dos portais.

## 6. Ao terminar uma ordem

Atualize o cartão do canvas e a cópia no vault, registre lições em `docs/agents/licoes-aprendidas.md` (via PR de docs) e reporte ao Orchestrator em uma linha: branch, SHA, gates rodados. A auditoria final do Codex (papel "Testes") acontece no fim de cada ordem, depois de tudo mergeado.
