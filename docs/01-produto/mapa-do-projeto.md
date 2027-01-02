---
tipo: produto
atualizado: 2027-01-02
tags:
  - produto
  - mapa
---

# Mapa do projeto

## Passagem ao Claude · 01/01/2027

- [[handoff]] contém a pausa, a primeira verificação e a sequência de integração.
- [[orientacoes-do-diego-2027-01-01]] reúne regras, limites de autonomia, fluxo visual e ambiente.
- [[inventario-git-2027-01-01]] separa main, branches publicadas, trabalho local e issues. Os 601 PRs estão em [[historico-prs-2027-01-01]]. Evidências por tarefa em [[fila-priorizada-telas-2026-12-31]].
- [[revisao-adrs-2027-01-01]] explica as 25 decisões (23 aceitas e duas substituídas) e como se relacionam. Aceite de 019 e 025 em [[aceite-adrs-019-e-025]]; pendências em [[decisoes-pendentes-do-diego]].
- Últimas notas de trabalho em [[2026-12-30]], [[2026-12-31]], [[2027-01-01]] e [[2027-01-02]].

Nota de entrada do vault da Leguelé Beer: por onde começar e onde está cada coisa.

## Produto

- [[visao]]: o que é a Leguelé Beer, público, escopo do MVP e restrições.
- [[mvp-corte]]: épicos que entram no MVP, no MVP+ e no Pós-MVP.
- [[roteiro-mvp]]: ordem de trabalho do MVP, começando pelo acesso.
- [[GLOSSARY]]: termos oficiais (por exemplo, Geladeira em vez de carrinho).

## Features (specs BDD)

- [[base-monorepo]]: monorepo, apps web e api, pacotes, testes, lint e CI (LB-1).
- [[identidade-visual]]: tokens de cor, tipografia e espaçamento; botão, badge e chip (LB-11, LB-12).
- [[api-base]]: Supabase local, Prisma, erros padronizados, Swagger e camadas da API (LB-3, LB-117, LB-118).
- [[testes-api]]: testes da API em unidade, integração com banco real e HTTP (LB-119).
- [[contratos-compartilhados]]: schemas Zod compartilhados e cliente tipado da API (LB-120).
- [[maioridade-entrada]]: confirmação de maioridade na entrada do site (LB-19).
- [[boas-vindas]]: tela inicial com entrar, criar conta e convidado (LB-24).
- [[termos-privacidade]]: Termos de Uso, Política de Privacidade e Entregas (LB-22).
- [[cadastro-login]]: cadastro e login com e-mail e senha (LB-25).
- [[recuperacao-senha]]: link por e-mail e nova senha (LB-27).
- [[guards-api]]: proteção da API e do site por autenticação e papéis (LB-28).
- [[catalogo]]: listagem, filtros, ordenação, faixa de categorias e esgotadas.
- [[layout-loja]]: cabeçalho (perfil à esquerda, logo menor, sem ícone da Geladeira) e barra inferior flutuante de 3 abas (Início, Produtos, Geladeira com contador no selo); decisão do Diego de 1/12 sobre o design de 28/11.
- [[conta]]: página Minha Conta (`/conta`), "Conta rica" com cartões de endereços e pedidos e Pedidos recentes (1/12).
- [[destaques-home]]: seção "Destaques da Leguelé" da home.
- [[banner-da-home]]: banner de marketing da home (LB-32, MVP+; mini-spec de decisão, não é o carrossel de destaques).
- [[busca-no-catalogo]]: busca por nome, estilo e texto no catálogo (LB-37, MVP+; mini-spec de decisão).
- [[exportar-dados-da-conta]]: baixar a cópia dos dados da conta, `GET /me/dados` (LB-23, só a exportação; a exclusão é do Diego).
- [[comprar-novamente]]: repetir um pedido anterior pelo detalhe do pedido (LB-70, MVP+; mini-spec de decisão).
- [[clube-chamada-da-home]]: chamada do Clube na home (LB-39, MVP+; rascunho vetável para o Diego, não decide produto).
- [[home-topo]]: topo da home (herói, cabeçalho com logo e faixa de categorias).
- [[acompanhar-pedido]]: Detalhe do pedido: 5 etapas, itens, endereço e "Confirmar pagamento" simulado (1/12; sem tempo real).
- [[erros-e-vazios]]: páginas 404 e de erro, falhas de carregamento e estados vazios.
- [[api-vercel]]: a API na Vercel, com a entrada serverless, CORS, trust proxy e o cron com segredo (LB-8, LB-122).
- [[produto]]: página de produto com ficha, desconto, estoque baixo e quantidade (LB-40, LB-41, LB-42).
- [[adicionar-do-card]]: colocar uma cerveja na Geladeira direto do card (LB-35).
- [[geladeira]]: o carrinho em prateleiras por categoria, com resumo, revalidação no servidor e persistência no navegador e na conta (LB-124, LB-47, LB-49, LB-50, LB-51, LB-52).
- [[dados-pessoais]]: editar o perfil com data de nascimento, maioridade no pedido e login ao finalizar (LB-29, LB-20, LB-31).
- [[conta-seguranca-suporte]]: trocar a senha com a sessão aberta e a página de contato, na Conta (MVP+).
- [[enderecos-entrega]]: endereços com busca por CEP, área de entrega e frete por distância com frete grátis (LB-30, LB-62, LB-63, LB-64, LB-66).
- [[decisoes-pendentes-conta-enderecos]]: sete pontos de produto da conta e dos endereços (editar endereço, principal, apelido, UF, fora da área, dados pessoais, chapéu do avatar), cada um com recomendação e alternativa.
- [[checkout]]: Entrega → Pagamento → Revisão, com Pix e cartão.
- [[cupons]]: cupom percentual ou de valor fixo no checkout e a tela do admin (LB-53 e LB-80, MVP+).
- [[pedidos-cliente]]: tela simples "Pagamento confirmado" e "Meus pedidos" com filtro por status (LB-61, LB-67; e-mail LB-81 em aberto).
- [[admin]]: área admin com cervejas e foto, estoque com mínimo, pedidos e status, e regras de entrega (LB-72, LB-73, LB-75, LB-76, LB-77).
- [[admin-numeros]]: pedidos por status e as 5 cervejas mais pedidas em 7 ou 30 dias, só contagens (LB-78, MVP+).
- [[pagamento]]: telas só visuais: Pix com QR inválido e validade de 30 min e cartão de teste em até 12x (Fase 2, ainda sem reespecificação); "Pagamento confirmado" e a rota do cliente para confirmar o pagamento simulado já valem (LB-57, LB-58, LB-60).
- [[email-pedido]]: e-mail de confirmação do pedido ao ficar "Pago", síncrono, com provedor pendente do Diego (LB-81).
- [[qualidade-compra]]: E2E da compra de ponta a ponta e revisão de segurança (inventário de rotas, posse, validação, banco fechado, limites, cabeçalhos) (LB-111, LB-112).

## Decisões (ADRs)

- [[ADR-001-stack]]: Next.js + NestJS + Prisma + Supabase + Vercel.
- [[ADR-002-hospedagem-api]]: hospedagem gratuita da API no MVP.
- [[ADR-003-pwa-mobile-first]]: site mobile-first em Next.js.
- [[ADR-004-mercado-pago]] (substituído pelo ADR-018): Mercado Pago em sandbox para pagamentos.
- [[ADR-005-monorepo-camadas]]: monorepo com arquitetura em camadas (com a seção Complemento).
- [[ADR-006-merge-por-agentes]]: merge de PRs pelo Orchestrator e pelo Devops.
- [[ADR-007-banco-de-teste]]: banco separado no Postgres local e service container no CI para os testes de integração.
- [[ADR-008-token-jwks-assimetrico]]: token da API validado só com chave assimétrica (JWKS), HS256 recusado.
- [[ADR-009-guard-global-fechado]]: rotas fechadas por padrão, papel lido do banco e 404 na posse.
- [[ADR-010-validacao-com-zod]]: validação com Zod em vez de class-validator.
- [[ADR-011-maioridade-proxy-cookie]]: maioridade pelo proxy, cookie de 30 dias e robôs de busca liberados.
- [[ADR-012-sessao-em-cookies-httponly]]: sessão em cookies HttpOnly, API chamada pelo servidor do site.
- [[ADR-013-link-gasto-so-no-post]]: link do e-mail só é gasto no POST.
- [[ADR-014-admin-so-com-email-confirmado]]: admin só com e-mail confirmado, lido pela API no banco.
- [[ADR-015-ferramentas-monorepo]]: pnpm + Turborepo, `@leguele/shared` compilado com `tsc`, Vitest em todos os pacotes e dependency-cruiser no CI.
- [[ADR-016-ciclo-continuo-da-banda]]: a ordem vira ciclo contínuo; decisão do Diego vai ao cartão de pendências e a banda segue; recomendada é aplicada e vetável.
- [[ADR-017-fotos-com-sessao-do-admin]] (aceito pelo Diego em 13/11): fotos das cervejas enviadas pelo servidor do site com a sessão do admin e política do armazenamento pelo papel admin, sem chave de serviço.
- [[ADR-018-pagamento-simulado]] (substituído pelo ADR-020): pagamento só visual, sem gateway, cobrança nem webhook; substituiu o ADR-004.
- [[ADR-020-aviso-de-portfolio-no-pagamento]] (Diego, 16/11): mantém o pagamento só visual e põe o aviso de projeto sem fins lucrativos e o botão "Voltar" em toda tela de pagamento; substitui o ADR-018.
- [[ADR-019-criacao-do-pedido-serializada-por-cliente]] (aceito em 02/01/2027; proposto pelo Back em 16/11): criar pedido numa transação com trava consultiva por cliente e trava das cervejas em ordem de id.
- [[ADR-021-merge-vira-deploy-na-vercel]] (aceito pelo Diego em 26/11): merge na `main` vira deploy na Vercel (Hobby), dois projetos `leguele-web` e `leguele-api`, preview por PR; o aceite autoriza os deploys por merge, inclusive o primeiro; a ligação ao GitHub, o Supabase de produção e as chaves são do Diego.
- [[ADR-022-funcao-serverless-empacotada-com-esbuild]] (14/12, PR #487): a função da API na Vercel é um bundle único com esbuild (`api/index.mjs` versionado reexporta `api/_bundle.mjs`), por causa do `ERR_REQUIRE_ESM`.
- [[ADR-023-dupla-verificacao-sem-o-codex]] (ordem do Diego, 14/12): dupla verificação independente antes do merge; substitui na prática a auditoria final do Codex.
- [[ADR-024-fluxo-direto-a-pagamento-confirmado]] (aceito pelo Diego em 14/12): "Finalizar pedido" vai direto a "Pagamento confirmado", sem telas de Pix, cartão e boleto; substitui o ADR-020 só no fluxo das telas.
- [[ADR-025-limites-de-requisicao-em-memoria-por-instancia]] (aceito em 02/01/2027; proposto em 16/12): os limites de requisição por IP e por conta valem por instância na Vercel, sem armazenamento compartilhado.

## Arquitetura

- [[visao-geral]]: visão geral da arquitetura.
- [[inventario-telas]] (com a [[lista-telas-redesign]], o plano de 29/11 e o estado em 15/12): inventário completo de telas (feitas, substituídas, fora do MVP e o que FALTA), com os estados de erro, vazio e carregando; cruza o canvas, o Figma, o design correto, as specs e o código.
- [[roteiro-de-conferencia-das-telas]]: checklist para o Diego conferir as 13 telas no celular (site publicado e local): o que olhar em cada uma e onde marcar ok ou ajustar.
- [[plano-de-encerramento]]: o que falta para finalizar (prazo de 23/12/2026 **vencido**: a seção 0.2 diz o que passou e o que segue do Diego; itens do Diego, checklist de entrega de portfólio, limpeza de tokens e linha do tempo).
- [[aceite-adrs-019-e-025]]: registro da proposta dos ADRs 019 e 025, aceitos em 02/01/2027.
- [[textos-de-sabor-propostos]]: proposta de 16 textos de notas de sabor (um por cerveja do seed), aguardando o Diego aprovar; nada aplicado.
- [[textos-ingredientes-harmonizacao]]: ingredientes e harmonização das 16 cervejas tirados só do material do Diego, com o que falta marcado "a confirmar" (LB-43).
- [[auditoria-lgpd]]: auditoria LGPD de portfólio (texto legal x o que se coleta x direitos do cliente), 12 lacunas com recomendação e o que é decisão do Diego.
- [[material-de-entrega]]: rascunho dos textos de apoio da entrega (descrição para LinkedIn e portfólio, 6 destaques técnicos com prova no repositório, 5 decisões de arquitetura).
- [[estimativa-excluir-conta]]: estimativa técnica de "Excluir minha conta" e "Exportar meus dados" (LGPD): modelo de anonimização, rotas, migration, riscos e esforço; só documento, a decisão de implementar é do Diego.
- [[ci-ganhos-de-tempo]] (com o [[ci-ganho-a-pronto]] para o Diego aplicar) e [[auditoria-de-indices]]: proposta de três ganhos de tempo no CI (depende do Diego) e auditoria dos índices do Prisma (sem migration necessária).
- [[vercel-projetos-e-cron]]: projetos Vercel, Build Command, rota da função e cron.
- [[backup-e-restauracao-supabase]], [[observabilidade-producao]], [[runbook-de-incidentes]], [[checklist-producao]] (pronto para apresentar), [[limites-e-custos-free]] (limites, consumo medido em 24/12 e risco de pausa), [[monitor-externo-health]] (proposta de monitor e alerta semanal), [[roteiro-de-demonstracao]] (apresentação de 5 minutos) e [[auditoria-de-dependencias]]: operação em produção (backup, logs e alertas, incidentes, dependências); [[pnpm-audit-no-ci-passo-a-passo]] cria o workflow da porta de auditoria. [[restauracao-do-supabase-passo-a-passo]] é o roteiro de restauração ensaiado. [[auditoria-de-indices]] registra a revisão dos índices do banco. [[auditoria-de-consultas]] mede as consultas com volume (dois achados de escala, "para se houver volume").

## Diário

- As daily notes ficam em `docs/05-diario/`, uma por dia (`AAAA-MM-DD.md`); a mais recente é a de data maior. Exemplo: [[2026-10-28]], o primeiro dia registrado.
- **Todas as dailies, em ordem:** [[2026-10-28]], [[2026-10-29]], [[2026-10-30]], [[2026-10-31]], [[2026-11-01]], [[2026-11-02]], [[2026-11-03]], [[2026-11-04]], [[2026-11-07]], [[2026-11-08]], [[2026-11-10]], [[2026-11-12]], [[2026-11-13]], [[2026-11-14]], [[2026-11-15]], [[2026-11-16]], [[2026-11-17]], [[2026-11-21]], [[2026-11-26]], [[2026-11-28]], [[2026-11-29]], [[2026-12-01]], [[2026-12-14]], [[2026-12-15]], [[2026-12-16]], [[2026-12-24]], [[2026-12-30]], [[2026-12-31]], [[2027-01-01]], [[2027-01-02]]. A de [[2026-12-15]] também registra o início do dia 16/12.

## Rascunhos e apoio

- [[LEIA-ME]]: estrutura do vault.
- [[backlog-snapshot]]: retrato do backlog do Notion antes da migração para o GitHub Issues.
- [[sequencia-telas]]: ordem de implementação das telas (1 a 9) e divergências do design que seguem a spec.
- [[maestri-banda]]: a banda de agentes do Maestri e o modelo de cada um.
- [[handoff]] para assumir um terminal. [[instrucoes-codex]] guarda o procedimento da ferramenta anterior.
- [[decisoes-pendentes-do-diego]] e [[paginas-do-projeto]] para decisões e revisão visual.
- [[plano-fim-mvp]]: plano de execução do fim do MVP (telas e APIs que faltam, ordem, donos e paralelismo).
- [[2026-11-29]]: daily de 29 e 30/11 (design exato do Diego em 17 telas e o layout global, checklist e pendências).
- [[2026-12-01]]: daily de 30/11 e 1/12 (navegação em 3 abas, notas do Diego, Conta rica, Pagamento confirmado e a fila de specs #455 a #462).
- [[2026-12-14]]: daily de 14/12 (restauração do backup na nova máquina, ambiente local refeito, correção dos testes de arquitetura no Mac e WIP de Produto).
- [[licoes-aprendidas]]: erros da banda e a regra que cada um gerou (todo agente lê no início de cada ordem).

- [[reconciliacao-issues]]: reconciliação das issues do MVP (21/11).
- [[domain]] (`docs/agents/domain.md`): como as skills leem a documentação de domínio deste vault.
- **Medição de tokens** (`docs/tokens/`, ordem de 21/11): [[baseline-2026-11-21]], [[fase1-2026-11-21]], [[fase1-contextmode-2026-11-21]], [[fase2-2026-11-21]], [[fase3-2026-11-21]], [[fase4-5-2026-11-21]] e [[ci-traces-playwright-2026-11-21]].

## Como abrir no Obsidian

No Obsidian, use "Abrir pasta como cofre" e escolha a pasta `docs/` do repositório (não a raiz). Os plugins e templates já estão em `docs/.obsidian/`, que não se edita à mão. Notas novas vão para `docs/00-inbox/` e os links são `[[wikilinks]]`.
