---
tipo: referencia
atualizado: 2027-01-01
tags: [handoff, produto, agentes]
---

# Orientações de Diego para dar continuidade ao Leguelé Beer

Comece pelo [[handoff]]. Esta síntese reúne orientações de Diego, decisões registradas e práticas do projeto. O histórico numerado com justificativas e opções vetáveis permanece em [[decisoes-pendentes-do-diego]]. A ordem de 01/01 é interromper o desenvolvimento, documentar e passar ao Claude. Retomar só com autorização.

## Produto e critério de conclusão

- Leguelé Beer é uma vitrine de portfólio para uma cervejaria artesanal de Maceió. Interface em português do Brasil, responsiva, desenhada primeiro para celular. Preservar identidade e vocabulário da marca, inclusive “Geladeira”. Consultar [[visao]], [[mvp-corte]], [[GLOSSARY]] e [[identidade-visual]]. Sem venda, cobrança real, dados de cartão ou gateway. Finalizar pedido vai direto à confirmação com o aviso de portfólio.
- A base de telas já existe. Conferir [[paginas-do-projeto]] e o delta em [[inventario-telas]] antes de recriar algo. Foco nas telas restantes do MVP+ liberadas por Diego, depois uma conferência rápida dele, correções, materiais visuais, pendências de API e operação, refino e entrega. A lista de fim está em [[plano-de-encerramento]]. As datas antigas não definem novo prazo.
- Não ampliar escopo só porque uma tela antiga mostra outra opção. Offline, app instalável, desktop dedicado, favoritos, Mix & Match, avaliações e várias fotos por cerveja estão fora do corte vigente. Clube é só chamada, números do Admin são contagens. Adiar banners editáveis do Admin. Textos de sabores, harmonizações e rótulos dependem de fonte confiável.
- Manter os planos gratuitos. Ver [[limites-e-custos-free]]. Cadastro real, monitor externo, backup, permissões, textos legais, mudanças de marca e conteúdo faltante precisam ser distinguidos do que já foi conferido em ambiente fictício. Não usar dados pessoais em evidências.

## Autonomia, equipe e comunicação

- Diego quer cerca de 90% do trabalho resolvido com autonomia. Seguir a política de `CLAUDE.md`. Decisões técnicas pequenas e reversíveis cabem à equipe. Registrar recomendações vetáveis nos casos 1, 2 e 9 quando permitido. Manter com Diego as mudanças de decisão, custos, contas, segredos, acessos, ações destrutivas, segurança, questões legais e exceções ao merge. Uma decisão de produto recomendada não autoriza publicação de conteúdo legal, cadastro externo ou gasto.
- Ao retomar, confirmar no Maestri o papel e o worktree. Só Orchestrator distribui ordens. Usar terminais visíveis, sem agentes internos ou cópias da conversa de outro cartão. Front cuida da interface e comparação, Back de contratos e regras, DevOps de CI e operação, Spec de documentação e critérios e Reviewer de análise independente. A disciplina cruzada é outra pessoa. Sem Postagens ou LinkedIn. Não enviar mensagens externas por conta própria.
- Na última conferência estavam visíveis Orchestrator, Front, Back, DevOps, Reviewer e Spec. Testes e Postagens não apareceram conectados. Houve interrupções por limite de uso em Front, DevOps e Spec. A prova do que subiu é o SHA remoto, mesmo que o terminal tenha sido interrompido. Não retomar um envio às cegas.
- Durante o trabalho, avisar de forma curta o que começou e qual é o próximo passo. Para entrega, preferir até cinco linhas com resultado, branch e SHA, testes e evidência, bloqueio e próximo passo. Tratar só decisões que exigem Diego e entregas relevantes. Registrar o restante no vault e nos cartões. Se uma tarefa travar, anotar motivo e seguir com outra independente quando houver ordem ativa. Ao terminar as páginas, aguardar conferência de Diego.
- Economizar contexto. Ler o diff e as seções necessárias, reaproveitar evidência apenas com mesmo SHA e ambiente, evitar capturas repetidas, releitura de históricos, compactações sucessivas e consultas pagas em laço. Na fase de economia foi usado um agente ativo por vez com revisões independentes em sequência. `/clear` só entre tarefas independentes com agente ocioso, sem comando, mensagem ou parecer pendente e com papel, pasta, SHA, alterações, testes, decisões e próximo passo salvos em `~/leguele/continuidade-leguele.md`. Preservar sessão se houver dúvida.
- O antigo ajuste do Codex de 32 mil para 100 mil tokens e as escolhas de modelos por papel são histórico. Não transferir configurações globais para Claude. No Mac, confirmar ambiente e skills do projeto em `.claude/skills`. Materiais antigos do Windows e nomes de modelos não são instrução para instalar ou trocar ferramentas. Não reativar automação horária, rotina de cinco minutos ou watchdog.

- **"Vou dormir" (reafirmado em 02/01/2027).** Quando Diego disser que vai dormir ou sair, o trabalho continua sozinho até ele voltar. O que depende dele vai para [[decisoes-pendentes-do-diego]], a equipe segue em outra tarefa e entrega um resumo curto na volta. Os limites de produção, migrations, segredos, custos e ações destrutivas continuam. Antes, conferir que o Mac fica acordado e avisar o que ainda falta liberar.

## Fluxo visual combinado

1. Front identifica falta de arte ou problema concreto de hierarquia, coerência, leitura, contraste ou toque. Conferir a spec e os componentes antes de pedir imagem nova. Preservar o que já foi aprovado.
2. Quando autorizado, Orchestrator leva o briefing ao mesmo chat **Projeto Leguelé Beer** no Brave. Uma imagem por pedido. Informar objetivo, dimensões, estados e restrições, só com referências sanitizadas. Nunca enviar tokens, acessos, dados pessoais ou material privado sem autorização. Front avalia o resultado e pede ajustes no mesmo chat até aprovar a referência. Aprovar arte e aprovar implementação são etapas separadas.
3. Manter os portais **Leguelé iPhone 390** (local) e **Leguelé Android** (Vercel) na rota em trabalho, respeitando a sessão. Não sair da conta. Conferir qual build está em cada um. A Vercel pode mostrar só a versão integrada. Distinguir redirecionamento, erro de conexão e tela renderizada.
4. Comparar captura real com arte em 360–430 px, verificar desktop, telas baixas, sem rolagem onde combinado, contraste, foco visível, teclado, toque, zoom, skeleton, vazio, erro, recuperação e sucesso. Usar axe e `foco-visivel.spec`. Anotar viewport, rota, estado, SHA e divergência residual. Seguir [[roteiro-de-conferencia-das-telas]].

## Ambiente e método de engenharia

- Monorepo pnpm/Turborepo. `apps/web` usa Next App Router. `apps/api` usa NestJS, por módulo com domínio independente, aplicação, infraestrutura e apresentação. `packages/shared` contém contratos Zod e lógica pura compilada para `dist`. Prisma e PostgreSQL, Supabase Auth e Storage. Ver [[revisao-adrs-2027-01-01]]. Site `leguele-web.vercel.app` e API `leguele-api.vercel.app` são projetos Vercel separados.
- No worktree certo, conferir `node -v` e `pnpm -v` contra `.nvmrc` (22.23.4) e `packageManager` (12.16.1). Validar dependências e build de shared antes de abrir preview. O ambiente do shell pode apontar para Node 26. Imagens da marca em `~/leguele/lb-data-priv/Imagens` e ferramentas locais em `~/leguele/scripts/`, fora do Git. Usar exemplos de variáveis da web e API. Nunca imprimir os valores nem colocar chaves privadas no navegador.
- Portas históricas 3000 catálogo, 3001 avatar ou testes de acesso, 3002 alternativa da home, 3333 API e 54322 Postgres local. Reidentificar processo e resposta HTTP. Não matar por PID antigo. **Não ligar Docker ou containers automaticamente** nem recriar monitor de recuperação. `db:start`, `db:stop` e `db:reset` dependem de ordem do Orchestrator. Testes somente em banco exclusivo `leguele_<agente>_test`. Conferir destino antes de usar `teste-integracao.sh`. Sem acesso local, registrar EPERM e o que não rodou.
- Começar pela história e exemplos BDD da spec, termos do domínio e testes da regra observável. Preferir fatias verticais pequenas, código legível e dependências explícitas. TDD com teste vermelho e implementação verde em commits distintos conforme `CLAUDE.md`. Refatoração separada. Demonstrar que teste novo ou alterado falha com mutação relevante, reverter a mutação e registrar a prova. Não enfraquecer asserções para passar.
- Durante edição, testes direcionados. Antes de entregar, rodar pela raiz `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm format:check` e `git diff --check`. Conferir arquitetura, build para mudanças de build/deploy e integração e E2E aplicáveis com ambiente isolado. O CI de main não atesta branch e checagem estática não substitui preview. Não declarar sucesso sem saída verificável.
- Backlog ativo no GitHub Issues. Buscar também fechadas antes de propor duplicata. Regras em `docs/agents/issue-tracker.md` e `docs/agents/domain.md`. Notion guarda pós-MVP e espelho de status pelo Orchestrator. Não criar issue, marco ou rótulo sem autorização. Specs em `docs/02-features/`. Diário e lições em PR de documentação separado. Fechar o relatório com candidatos a ADR ou indicação de que não há.

## Arquivos locais de apoio

Em `~/leguele/`, consultar `briefing-admin-cupons.md` para arte e estados, `roteiro-design-leguele.md` para o processo de 30/12 e `qualidade-codex-2026-12-30.md` para verificações históricas. `BRIEFING-AGENTES.md` e `BRIEFING-ORCHESTRATOR.md` contêm referências antigas a serviços, datas e branches. Conferir tudo contra o [[handoff]]. No vault da main local há notas avulsas sobre Docker, melhorias visuais de 27/11 e economia de tokens, além de capturas da Geladeira. Não comitar esse material pessoal. Os caminhos de Windows nessas notas são históricos.

## Entrega e recuperação

Diego reforçou que commit local sozinho não protege o trabalho. Durante uma ordem ativa, concluir os gates e revisões, enviar a branch de tarefa e comparar `git rev-parse HEAD` com `git ls-remote --heads origin refs/heads/<branch>`. Registrar separadamente commit, push, PR, CI, merge e deploy. Sem push forçado, sem atribuição de IA em commits ou PRs, sem copiar credencial do Chaveiro. Esta passagem fica local durante a pausa.

Ver [[ADR-006-merge-por-agentes]], [[ADR-023-dupla-verificacao-sem-o-codex]] e [[ADR-021-merge-vira-deploy-na-vercel]]. Uma aprovação antiga não cobre nova ponta. Após autorização e merge, conferir ambos os deploys, versão da API em `/health` e smoke conforme [[checklist-producao]]. Se algo falhar, consultar [[runbook-de-incidentes]]. Jamais confundir permissão de uma migration com autorização de outra.

## 02/01/2027

- O Orchestrator tem permissão total para decidir o que aprovar no projeto; chamar Diego só quando for muito necessário. Segredos, contas externas, custos e apagar dados continuam fora.
- Manter todas as notas atualizadas e organizadas.
