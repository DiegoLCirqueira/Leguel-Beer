---
tags: [handoff]
atualizado: 2026-12-24
---

# Handoff

Sobrescrito pelo Orchestrator ao fim de cada ordem (regravado pelo Spec em 24/12 noite, a pedido). A próxima conversa começa lendo este arquivo, a daily mais recente ([[2026-12-24]]) e [[licoes-aprendidas]]. **Confirme o seu papel com `maestri list` antes de agir** (lição de 24/12).

## Estado em 24/12 à noite

- **Auditoria final: "Ordem aprovada".** A `main` está em `fc6473c6` (de `4653aa7a` até aqui são os #604 a #623; lista em [[2026-12-24]]). Produção: `/health` com banco `up`, API em `e9a0ea2`, smoke 5 de 5.
- **Incidente do dia:** o Supabase Free pausou o `leguele-beer` (~8 dias sem atividade); restaurado às 21:57Z por "Resume project", sem custo e sem perda de dados. O cron diário **não** evitou a pausa. Passos em [[runbook-de-incidentes]] (seção 3.1); explicação e prevenção em [[limites-e-custos-free]] e [[monitor-externo-health]].
- **Entrou na `main` hoje:** keep-alive do Supabase no cron (hipótese, não prova), texto legal com data de nascimento (#611), roteiro de exclusão de conta por e-mail (#612), deps da API (#613), perf das boas-vindas (#614, #615), mensagem de 429, metadados, overrides do `pnpm audit`, `POST /me/profile` exigindo a conta no Auth (#616), testes de rotas protegidas e de foco visível, [[auditoria-de-consultas]], [[roteiro-de-conferencia-das-telas]].
- **Prazo de 23/12 vencido:** ver [[plano-de-encerramento]], seção 0.2. O Diego define a nova data de entrega.
- **Rondas de produção** (smoke com `/health`, CI da `main`, painel da Vercel só observando): a cada 30 minutos pelo Devops. Sem polling em laço; nunca forçar redeploy.

## Próximos passos

1. **Diego:** responder os itens 16 a 27 abaixo; o mais curto e útil agora é o **27** (criar uma conta de teste no site publicado e dizer se o cadastro concluiu; rollback é um clique na Vercel).
2. **Diego confere as telas** pelo [[roteiro-de-conferencia-das-telas]] e devolve a lista numerada; o Front e o Back corrigem em PRs pequenos, em lote por tema (100 deploys por dia no Hobby).
3. **Spec:** conferir e corrigir o [[inventario-telas]] (as rotas `/conta/dados-pessoais` e a edição de endereço existem no código); atualizar o [[mapa-do-projeto]] a cada nota nova.
4. **Devops:** manter as rondas; anotar na [[checklist-producao]] o monitor externo quando o Diego criar a conta.
5. **Orchestrator:** novo cronograma depois da nova data; limpeza final (revogar o token do GitHub, apagar segredos temporários) e dados de demonstração ao encerrar.

## Pendências do Diego (nota "Decisões pendentes", itens 16 a 27)

- **16.** E-mail de contato da Privacidade (`apps/web/src/content/legal.ts`): confirmar se é o certo.
- **17.** Versão de aceite mantida em `2026-12-15` (vetável): se quiser aceite fiel, subir web e API para `2026-12-24`.
- **18.** Encerramento: apagar Auth e tabelas **ou** excluir o projeto Supabase (pausar não vale); escolher a data.
- **19.** Contraste de texto sobre foto (boas-vindas, entrar, criar conta, produto, catálogo): só o olho dele prova.
- **20.** Performance (decisão visual): produto com LCP de 2,6 s e fundo de barris de 94 KB; conferir o fundo das boas-vindas em tela larga.
- **21.** CI (só ele cria workflow): passo do bundle da Vercel, `audit.yml` ([[pnpm-audit-no-ci-passo-a-passo]]) e ganhos A, C1 e C2 ([[ci-ganhos-de-tempo]]).
- **22.** Conta do monitor externo (UptimeRobot ou Better Stack) e conferir se o Supabase avisa por e-mail antes de pausar.
- **23.** Endurecimento opcional do `POST /me/profile` (já feito no #616).
- **24.** Dependências com versão maior adiadas: helmet 9, prisma 8, TypeScript 7, Supabase CLI 3.
- **25.** Página offline ou service worker: precisa de arte e texto de marca.
- **26.** Consultas da API: só informativo (nada a ganhar no volume real).
- **27.** Teste de cadastro em produção (depois do deploy do #616).
- **Mais, do [[plano-de-encerramento]]:** backup (plano e 1º dump), aceite ou veto do ADR-019 e do ADR-025 ([[aceite-adrs-019-e-025]]), origem do frete em `/admin/entrega`, revogar o token do GitHub, chapéu do avatar, "Retirada" e "R$ 150" fixo nos textos, logo e arte, piso de 9 px, moldura da Geladeira, fotos de rótulos (LB-124), textos de sabor ([[textos-de-sabor-propostos]]) e decidir a exclusão e exportação de conta ([[estimativa-excluir-conta]]).

## Ambiente e acessos

- Repositório principal em `~/leguele/lb-data-priv/Código` (`main`, só leitura); worktrees irmãos em `~/leguele/`; imagens em `~/leguele/lb-data-priv/Imagens`. Portais do Maestri: "Leguelé iPhone 390" = localhost, "Leguelé Android" = site publicado.
- Produção: site `leguele-web.vercel.app`, API `leguele-api.vercel.app` (Hobby, [[vercel-projetos-e-cron]]), Supabase `leguele-beer` (Free). Script de smoke fora do git em `~/leguele/scripts/smoke-producao.sh`.
- **Só o Orchestrator faz push e merge**; agentes não criam nem revogam tokens; nenhum agente entra no painel do Supabase com a credencial do Diego sem ordem dele.

## Regras permanentes (da ordem do redesign, seguem valendo)

- Cada PR em worktree próprio a partir da `origin/main`; PR que é base de outro não apaga a branch no merge (lição do #483, [[licoes-aprendidas]]); sem atribuição a IA; `git push origin <branch>`, nunca `git push HEAD`.
- Texto legal (`legal.ts`, Termos, Privacidade, Entregas) **intocado**, salvo ordem do Diego (a frase do ViaCEP entrou no #520); as pendências legais estão no fim de [[checklist-specs-vs-design]].
- O stash `obsidian` e `docs/.obsidian` são do Diego; nunca adicionar.
- Cabeçalho e barra: aguardar as variações do GPT para qualquer ajuste visual novo.
