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
- **Mergeados em 14 e 15/12:** #482, #484, #485, #486, #487, #488, #489, #492, #493, #494, #495, #496.

## Estado

- **Aguardam o Diego olhar as telas** (CI verde e Reviewer aprovado): #479 Produto, #480 ícones, #481 Catálogo, #490 herói, #491 Checkbox. Portal "Leguelé iPhone 390" = localhost com a branch `preview/verificacao-diego` (todas as telas novas); "Leguelé Android" = site publicado.
- **Migration das fotos (#496, `20261201140000`) NÃO aplicada em produção** (a `main` tem 29 migrations; produção tem 28, até `20261201130000`): cria 2 buckets (`cervejas` público e `cervejas-envio` privado, 40 KB WebP), o schema `app_guard` com `app_guard.is_admin()` e 4 políticas de admin; o Storage de produção está vazio, então nada é sobrescrito. Antes de aplicar, a API de produção precisa de `SUPABASE_URL` e `SUPABASE_ANON_KEY` (sem eles o envio de foto dá 503; ver `apps/api/README.md`) e depois conferir com as 2 queries do README. Aplicar quando o admin de fotos entrar, só com aviso ao Diego.
- **Branches locais não publicadas:** `refactor/components-ui-g2` e `wip/leguele-fup3` (obsoletas); `feat/api-buckets-da-foto` (#412 antigo) fechada e preservada.
- **Segredos:** token temporário do GitHub e arquivos do banco de produção só no diretório de rascunho da sessão; revogar e apagar quando não houver mais merges.
- **Hobby da Vercel builda um deploy por vez**, e o preview do web sem variáveis falha de propósito (ver [[licoes-aprendidas]]).
- **Terminais de agentes** que voltam com `claude --continue` herdam a conversa do Orchestrator: dar `/clear` e reenviar o briefing.

## Próximo

1. Diego olha as telas e responde; então o Orchestrator manda mergear #479, #480, #481, #490 e #491 pela regra da dupla verificação (merge = deploy em produção, ADR-021).
2. Telas novas (Criar conta, Maioridade etc.) só depois de o Diego validar as existentes.
3. Limpeza final: revogar o token do GitHub e apagar os segredos temporários.

## Pendências do Diego

- Olhar as telas; criar a conta admin pelo site; aceitar os plugins do Obsidian na primeira abertura.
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
