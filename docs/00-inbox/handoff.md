---
tags: [handoff]
atualizado: 2026-12-15
---

# Handoff

Sobrescrito pelo Orchestrator ao fim de cada ordem. A próxima conversa começa lendo este arquivo, a daily mais recente ([[2026-12-14]]) e [[licoes-aprendidas]].

## Última ordem: ambiente novo, produção no ar e dupla verificação (14 e 15/12)

- **Máquina nova (Mac):** repo principal em `~/leguele/lb-data-priv/Código` (branch `main`, só leitura), worktrees irmãos em `~/leguele/`, imagens em `~/leguele/lb-data-priv/Imagens`. Node 22 em `~/.local/node/bin`, Docker no ar (Supabase local), `pnpm dev` com web 3000 e API 3333. O vault do Obsidian é a pasta `docs/` (config já em `docs/.obsidian`, não editar).
- **Produção no ar na Vercel:** site `leguele-web.vercel.app` e API `leguele-api.vercel.app` (Hobby, [[vercel-projetos-e-cron]], [[ADR-021-merge-vira-deploy-na-vercel]]). A função da API é um bundle único com esbuild ([[ADR-022-funcao-serverless-empacotada-com-esbuild]]). Supabase `leguele-beer` (Free, sa-east-1, Data API desligada, 28 migrations aplicadas) com o catálogo semeado (4 categorias, 16 cervejas, entrega) por `db:seed:producao`, que só cria o que falta. **A conta admin não é semeada na nuvem:** o Diego cria pelo site e confirma o e-mail (ADR-014).
- **Fluxo de pagamento decidido pelo Diego** ("siga com o recomendado", virada de 14 para 15/12): "Finalizar pedido" vai direto a "Pagamento confirmado" ([[ADR-024-fluxo-direto-a-pagamento-confirmado]], [[checkout]], [[pagamento]]).
- **Dupla verificação, sem o Codex** ([[ADR-023-dupla-verificacao-sem-o-codex]]): gates locais do autor, Reviewer, revisão cruzada de outra disciplina e gates do Orchestrator no resultado do merge. Pegou erros reais antes de subir. O briefing dos agentes é `~/leguele/BRIEFING-AGENTES.md`.
- **Mergeados em 14/12:** #482, #484, #485, #486, #487, #488, #489, #492, #493, #494, #495, #496.

## Estado

- **Aguardam o Diego olhar as telas** (CI verde e Reviewer aprovado): #479 Produto, #480 ícones, #481 Catálogo, #490 herói, #491 Checkbox. Portal "Leguelé iPhone 390" = localhost com a branch `preview/verificacao-diego` (todas as telas novas); "Leguelé Android" = site publicado.
- **Migration das fotos (#496) NÃO aplicada em produção:** cria o bucket `cervejas` (o Storage de produção está vazio); aplicar quando o admin de fotos entrar, só com aviso ao Diego.
- **Branches locais não publicadas:** `refactor/components-ui-g2` e `wip/leguele-fup3` (obsoletas); `feat/api-buckets-da-foto` (#412 antigo) fechada e preservada.
- **Segredos:** token temporário do GitHub e arquivos do banco de produção só no diretório de rascunho da sessão; revogar e apagar quando não houver mais merges.
- **Terminais de agentes** que voltam com `claude --continue` herdam a conversa do Orchestrator: dar `/clear` e reenviar o briefing.

## Próximo

1. Diego olha as telas e responde; então o Orchestrator manda mergear #479, #480, #481, #490 e #491 pela regra da dupla verificação (merge = deploy em produção, ADR-021).
2. Telas novas (Criar conta, Maioridade etc.) só depois de o Diego validar as existentes.
3. Limpeza final: revogar o token do GitHub e apagar os segredos temporários.

## Pendências do Diego

- Olhar as telas; criar a conta admin pelo site; aceitar os plugins do Obsidian na primeira abertura.
- Política de Privacidade cita "serviços de mapas" (texto legal, decisão dele).
- Fotos dos rótulos de marcas de terceiros (LB-124), quando tiver.
