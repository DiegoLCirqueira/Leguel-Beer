---
tipo: revisao
atualizado: 2027-01-01
tags: [adr, handoff]
---

# Decisões de arquitetura em vigor · 01/01/2027

Conferidos os 25 registros em `docs/03-decisoes/`. **21 aceitos, dois substituídos, dois propostos**. Esta é a leitura atual para [[handoff]]. Os registros originais preservam a decisão e sua data. O cartão antigo de Mercado Pago no Maestri e as menções a Codex em instruções históricas não devem comandar a implementação.

## Pontos que mudam a retomada

- **019 e 025**. A implementação e as evidências de teste não equivalem ao aceite de Diego. Registrar resposta individual em [[aceite-adrs-019-e-025]]. Até lá, conservar `proposto`. No 019, distinguir a serialização no banco da experiência visual direta do 024. No 025, contadores podem reiniciar e coexistir em instâncias diferentes.
- **004 → 018 → 020 → 024**. Os dois primeiros estão substituídos. O 024 substitui só a navegação prevista pelo 020. Preservar aviso de portfólio, ausência de venda real e de gateway. Não coletar dados de cartão.
- **006 + 023 + 021**. Reviewer e disciplina cruzada independentes avaliam o mesmo SHA. CI concluído com sucesso nesse SHA, base sem conflito, sem atribuição a IA e verificações no resultado da integração. Alteração de SHA exige renovar as duas análises. A decisão de merge cabe ao Orchestrator. O DevOps executa e verifica a publicação. O papel Testes pode complementar se disponível.
- **016**. A interrupção e a troca da ferramenta são orientações de operação. Não houve alteração arquitetural. Não religar rotinas ou iniciar outra ordem por causa do ciclo contínuo.

## Índice conferido

| Registro original | Situação | Aplicação hoje |
| --- | --- | --- |
| [[ADR-001-stack]] | aceito | Next.js e NestJS, Prisma e Postgres. Supabase para banco, Auth e Storage. Só a API acessa dados do negócio. |
| [[ADR-002-hospedagem-api]] | aceito | API em função Vercel Hobby separada da web. Para empacotamento atual ver 022. |
| [[ADR-003-pwa-mobile-first]] | aceito | Web responsiva, base 360–430 px. Instalação de PWA adiada. |
| [[ADR-004-mercado-pago]] | substituído | Mercado Pago saiu do escopo. Ver 018, 020 e 024. |
| [[ADR-005-monorepo-camadas]] | aceito | Monorepo com pnpm e Turbo. Domínio independente, contratos puros compartilhados. |
| [[ADR-006-merge-por-agentes]] | aceito | Orchestrator decide, DevOps executa. Revisões reforçadas pelo 023. |
| [[ADR-007-banco-de-teste]] | aceito | Banco de integração separado. Em CI usar serviço Postgres. |
| [[ADR-008-token-jwks-assimetrico]] | aceito | JWT por JWKS assimétrico. Somente ES256 e RS256. |
| [[ADR-009-guard-global-fechado]] | aceito | Rotas protegidas por padrão. Abertura precisa ser explícita. |
| [[ADR-010-validacao-com-zod]] | aceito | Schemas Zod compartilhados e validação na borda HTTP. |
| [[ADR-011-maioridade-proxy-cookie]] | aceito | Verificação de maioridade por proxy e cookie. |
| [[ADR-012-sessao-em-cookies-httponly]] | aceito | Sessão mantida no servidor do site com cookies HttpOnly. |
| [[ADR-013-link-gasto-so-no-post]] | aceito | Só o POST consome o link de uso único. Preservar o GET contra pré-carregamento. |
| [[ADR-014-admin-so-com-email-confirmado]] | aceito | Exigir e-mail confirmado para acesso administrativo. |
| [[ADR-015-ferramentas-monorepo]] | aceito | Versões fixadas. Compilar shared antes dos consumidores, respeitar Vitest e dependency-cruiser. |
| [[ADR-016-ciclo-continuo-da-banda]] | aceito | Ciclo contínuo somente enquanto houver ordem ativa. Pausa expressa em vigor. |
| [[ADR-017-fotos-com-sessao-do-admin]] | aceito | Envio com sessão do Admin para área privada e validação da imagem antes da publicação. |
| [[ADR-018-pagamento-simulado]] | substituído | Pagamento só visual detalhado por 020. Ver 024 para a navegação atual. |
| [[ADR-019-criacao-do-pedido-serializada-por-cliente]] | proposto | Trava transacional por cliente e depois cervejas em ordem de ID. Aceite pendente. |
| [[ADR-020-aviso-de-portfolio-no-pagamento]] | aceito | Manter o aviso de portfólio sem fins lucrativos. Fluxo de telas atualizado por 024. |
| [[ADR-021-merge-vira-deploy-na-vercel]] | aceito | Merge em main aciona deploy. Conferir os dois projetos e a versão em /health. |
| [[ADR-022-funcao-serverless-empacotada-com-esbuild]] | aceito | Empacotar a função da API com esbuild. O detalhe de webpack em 002 é histórico. |
| [[ADR-023-dupla-verificacao-sem-o-codex]] | aceito | Duas verificações independentes no SHA vigente. Substitui a exigência de auditoria final pelo Codex. |
| [[ADR-024-fluxo-direto-a-pagamento-confirmado]] | aceito | Finalizar pedido leva diretamente a Pagamento confirmado, sem Pix, cartão, boleto ou cobrança. |
| [[ADR-025-limites-de-requisicao-em-memoria-por-instancia]] | proposto | Limitação por IP e por conta em memória por instância ativa, sem contador global. Aceite pendente. |

## Como manter

Para criar ADR, verificar em conjunto se a decisão é difícil de reverter, surpreendente sem contexto e fruto de uma escolha real entre alternativas. Preservar o texto aceito. Se Diego mudar a decisão, registrar a substituição em novo ADR, relacionar os dois e atualizar o mapa e o fichário. Produto vai à spec e decisões pequenas ao diário. Nenhum novo candidato identificado na passagem. Ver [[mapa-do-projeto]] e [[decisoes-pendentes-do-diego]].
