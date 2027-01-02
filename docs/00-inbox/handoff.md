---
tags: [handoff, retomada]
atualizado: 2027-01-02
---

# Leguelé Beer · comece aqui, Claude

> [!success] Desenvolvimento retomado em 02/01/2027
> Diego liberou commits, envio e desenvolvimento, e delegou as aprovações do projeto ao Orchestrator. A pausa de 01/01 acabou. Estado vivo no cartão "Status da banda" e em [[decisoes-pendentes-do-diego]].

> [!warning] Estado em 02/01/2027
> A `main` está em `6ee72a18`. O banner do catálogo (#712) e o avatar da Conta (#714) foram mergeados. Estão abertos o #715 (`feat/web-cupons`), o #716 (`feat/api-ingredientes-e-harmonizacao`) e o #717 (`feat/web-seguranca-e-suporte`). A migration de cupons em produção está aprovada, só com backup antes, as duas revisões e API e site prontos ([[decisoes-pendentes-do-diego]]).
>
> **As seções "O que está em cada lugar", "Ordem de integração" e "Primeiros passos seguros" abaixo são um retrato de 01/01:** SHAs, pendências e o que estava só no Mac podem ter mudado. Conferir no GitHub antes de agir.

## Onde está a cópia certa

No Mac, entre em `~/leguele/leguele-docs-30-12`, branch `docs/retomada-30-12`. Abra a pasta `docs` desse worktree no Obsidian. O vault antigo em `~/leguele/lb-data-priv/Código/docs` está na main local `08237150`, 227 commits atrás. Não atualizar esse checkout por cima das notas pessoais. As pastas de trabalho são irmãs em `~/leguele/`. Um clone novo perde os arquivos sem commit.

1. Leia `AGENTS.md`, `CLAUDE.md` e [[orientacoes-do-diego-2027-01-01]] para regras de trabalho, qualidade, design e limites de autonomia. Consulte [[licoes-aprendidas]] e [[maestri-banda]] conforme o papel.
2. Abra [[inventario-git-2027-01-01]] e seu anexo [[historico-prs-2027-01-01]] para localizar cada pasta, diferença local, branch remota, PR recente e issue aberta. [[fila-priorizada-telas-2026-12-31]] detalha testes, pendências técnicas e dependências por entrega.
3. Use [[mapa-do-projeto]], [[revisao-adrs-2027-01-01]], [[decisoes-pendentes-do-diego]], [[paginas-do-projeto]] e [[plano-de-encerramento]] para produto, arquitetura e escopo. Histórico em [[2026-12-30]], [[2026-12-31]] e [[2027-01-01]]. Fora do Git há contexto adicional em `~/leguele/continuidade-leguele.md`.

## O que está em cada lugar (retrato de 01/01)

- **Integrado no GitHub** em 01/01 às 23h35–23h41 de Maceió, [main](https://github.com/DiegoLCirqueira/Leguel-Beer/commit/55a11624c99e11ea06a4d7f42b99a60632870f13) `55a11624`, PR #711 de 29/12, CI de main verde. Nenhum PR aberto. Entraram, entre outros, categorias, busca, exportação de dados, limites, testes e documentação preparatória. Deploy e estado do banco não foram verificados. Especificação integrada não prova implementação.
- **Enviado em branches**. A fila abaixo está no GitHub nos SHAs indicados, exceto a correção de Segurança. Também estão lá a base de Cupons `0777e907` e a interface de login social `b7d0b91d`. Nenhum desses pushes equivale a merge ou CI do PR.
- **Somente no Mac**. Segurança `b004ccbb` → `ec06d4c5`, alternativa da home `b4f64f02` mais cinco arquivos, dez arquivos da API e cinco da web de Cupons, duas notas LB-43 e os demais itens do inventário. A própria branch desta passagem inclui `3e358aff`, `120b80a7` e o registro de encerramento. Consulte `git log --oneline origin/main..HEAD` aqui. Ainda precisa de revisão e envio separado. Não publicar tudo em lote.

## Ordem de integração quando Diego retomar (retrato de 01/01)

| Vez | Branch | Ponta local | Condição específica |
| --- | --- | --- | --- |
| 1 | `feat/web-banner-do-catalogo` | `5fd8b9f4` | Duas aprovações em 30/12. Falta recorte real no celular e conferir base, gates e CI. |
| 2 | `feat/web-avatar-da-conta` | `960b25f1` | Substitui `8d87c035`. Validar autenticado e renovar as duas revisões. Depois reconciliar `docs/inventario-telas-mvp-mais`. |
| 3 | `test/api-limite-das-categorias-do-admin` | `6a73257a` | Banco isolado e teste de cota por conta. |
| 4 | `feat/api-ingredientes-e-harmonizacao` | `37f62888` | LB-43. Exige migration específica antes do merge. |
| 5 | `feat/web-abas-da-ficha` | `4eb2e129` | LB-43. Realinhar após squash da API. |
| 6 | `feat/api-numeros-do-admin` | `7fac2db3` | LB-78. Conferir contagens e autorização. |
| 7 | `feat/web-admin-numeros` | `76f79e98` | LB-78. Realinhar após squash da API. |
| 8 | `fix/web-privacidade-baixar-dados` | `2efff17c` | Conferir versão do texto e exportação existente. |
| 9 | `feat/web-aviso-de-cookies` | `f84982db` | Aviso informativo. |
| 10 | `feat/web-chamada-do-clube` | `c88d53a5` | Conferir altura disponível e conflito com Abas. |
| 11 | `feat/web-seguranca-e-suporte` | `ec06d4c5` | Remoto em `21e1d245`. Revalidar POST sem JS e revisões. |

**Outras frentes**. Prosseguir depois com Cupons (API antes da integração web), login social, exclusão de conta com flag desligada e tratamento da senha de contas sociais. A preparação visual paralela não muda a ordem. LB-79 segue adiado. O banner da home é uma alternativa local. Não substituir o do catálogo sem decisão. Detalhes e critérios em [[fila-priorizada-telas-2026-12-31]].

## Primeiros passos seguros (retrato de 01/01)

```sh
cd ~/leguele/leguele-docs-30-12
git status -sb
git log --oneline origin/main..HEAD
git worktree list
git ls-remote --heads origin
gh pr list --state open
git -C ../leguele-front-banner status -sb
git -C ../leguele-front-banner rev-parse HEAD
```

O GitHub CLI pode precisar de sessão local autenticada. Não copiar tokens para notas ou mensagens. Conferir também arquivos novos, processos, portas, branch de destino e o SHA completo antes de qualquer alteração. Não usar reset, clean, troca de branch, stash ou rebase sobre trabalho alheio. Não religar Docker, containers ou monitor de recuperação automaticamente. Preservar os quatro stashes, `docs/.obsidian` e capturas pessoais.

**Primeiro resultado esperado depois da liberação**. Abrir `/catalogo` no preview correto, conferir o recorte com o Front e registrar evidência. Se a ponta mudar, repetir ambas as revisões. Um PR por vez, gates no resultado da integração, CI verde, Orchestrator decide e DevOps executa o squash. Conferir depois o deploy. Se houver bloqueio, anotar e avançar apenas em trabalho independente autorizado.

> [!danger] Produção
> [[ADR-021-merge-vira-deploy-na-vercel]] torna o merge uma ação de publicação. O OK anterior de Diego cobre exclusivamente `20261227120000_beers_ingredients_pairing` com backup e [[roteiro-migration-lb43]]. Sem evidência de aplicação nesta passagem. A migration de Cupons foi aprovada em 02/01, só com backup antes, as duas revisões e API e site prontos. Não usar produção para testes. Ver [[runbook-de-incidentes]] e [[monitor-externo-health]].
