---
tags: [handoff]
atualizado: 2026-12-26
---

# Handoff

Sobrescrito pelo Orchestrator ao fim de cada ordem (regravado pelo Spec em 26 e 27/12, a pedido). A próxima conversa começa lendo este arquivo, a daily mais recente ([[2026-12-24]], com as seções "Depois da daily") e [[licoes-aprendidas]]. **Confirme o seu papel com `maestri list` antes de agir** (lição de 24/12).

## Estado em 26/12 à noite (e 27/12)

- **`main` em `c0b31b64`**; **API em produção na `4a4243a`** (#670, lida no `/health` às 00:47Z de 27/12; não houve commit de código da API depois) com `/health` em `database: up`; o deploy do log do cron (#656, `351f275`) foi antes das 07:00Z do cron de 27/12. Desde o handoff anterior entraram: #654 (`487fbe3d`, "Tentar de novo" do catálogo e do produto), #655 (`417268c3`, daily dos #650 a #653), #656 (`351f2757`), #657 (`5dde4f55`, foco na página de erro) #658 (`985941e6`, a11y do admin: foco nos formulários e retries), #659 (`f151a010`, `role="alert"` só no texto do admin), #660 (`511b8fca`, fonte e limite da medição de ~75 ms) e #661 (`53bc43f0`, a daily). O **#662 (`a07ad78e`, a11y de loja, conta, produto e nova senha, 24 arquivos)** também entrou na `main`; o **site só sobe com o próximo deploy do web** (o #662 vai com ele). Depois do #663 entraram: **#664** (`1eed3d1e`, inventário das telas que faltam, em [[inventario-telas]]), **#665** (`84204380`, linha entre as etapas e botão "Atualizar" no detalhe do pedido) e **#666** (`1dff954e`, fila de criação de pedido com prazo de 8 s e `P2028` devolvido como 503 `ORDER_BUSY`). Também entraram **#667** (`07d1d3b3`, rótulo das etapas a 360 px) e **#668** (`23dc7df3`, frete grátis, LB-44). Depois do #671: **#669** (`d2f40c6c`, flake do cron), **#670** (`4a4243a5`, itens do pedido com volume e imagem), **#672** (`538a6d18`, LB-45 "Do mesmo estilo"), **#673** (`b699b9fe`, README do banco de teste por agente), **#674** (`0cfa3a7d`, seed do admin no banco do agente), **#675** (`70b226d1`, miniatura e volume dos itens do pedido), **#676** (`4a1e73c9`, políticas das fotos só no CI ou opt-in) e **#677** (`7b8d2572`, mini-specs de busca, comprar novamente e banner). Também entraram **#678** (`cbeb48aa`, spec do 404), **#679** (`1c34cf15`, LB-70, comprar novamente) e **#680** (`c0b31b64`, spec alinhada). O PR desta daily é o **#681**. **Em andamento:** Back, LB-74 (categorias no admin, sem migration) e, depois, LB-37 (busca em `/catalogo`, ver [[busca-no-catalogo]]). A lista por assunto está em [[2026-12-24]].
- **Decisão vetável do Orchestrator (#662):** `nova-senha` entrou no #662; `finalizar-pedido:384` (trecho com link e parte da frase dentro do alerta) **ficou como estava**.
- **Prazos finais:** pool com 5 s e 8 s, `/health` em 6 s (#653), keep-alive do cron em 5 s e `maxDuration` de 30 s; a fila em memória das criações de pedido passou a ter **prazo de 8 s** (#666; estourou, responde 503 `ORDER_BUSY`), mantido em 8 s e **6 s só se o log mostrar necessidade** ([[runbook-de-incidentes]], seção do pool).
- **Pool:** a primeira versão (`max - 1`) estava errada porque cada criação segura 2 conexões; foi medido no carga-leve (20 clientes, rotas concorrentes) no CI, e o resultado final é pool de 3 e 1 criação por vez ([[licoes-aprendidas]]). A lentidão do `/health` (4,36 s e 4,01 s, ambas 200, `curl` total do Mac) tem causa **não confirmada**: conexão fria do pool, partida fria da função ou rede/Mac (DNS/TLS); o `SELECT` terminou antes dos 4 s.
- **Incidente de 24/12 (Supabase pausado):** resolvido às 21:57Z; passos em [[runbook-de-incidentes]] (3.1 e os modos de falha novos); prevenção e monitor em [[monitor-externo-health]] e [[limites-e-custos-free]]. O keep-alive do cron é hipótese, não prova.
- **Prazos em produção:** o `/health` responde "fora do ar" em 6 s (#653), o keep-alive do cron tem prazo total de 5 s e as rotas autenticadas da API devolvem 503 `AUTH_UNAVAILABLE` em até 3 s mais um retry (o login em si é no Supabase); todo caminho que sai do processo tem prazo ([[licoes-aprendidas]]).
- **Rondas do Devops desta máquina ficaram intermitentes:** o Mac suspende no meio dos comandos (medido em 1054 s numa ronda de 26/12) e a leitura sai vazia; falhas do smoke mudam de rota a cada rodada. **Provavelmente não é queda de produção** (as travadas de 25 e 26/12 não foram provadas), mas deixa buracos de horas sem conferir o CI e os painéis (itens 30 e 31).
- **Prazo de 23/12 vencido, segundo a daily de 24/12:** o Diego define a nova data de entrega ([[plano-de-encerramento]], seção 0.2).

## Próximos passos

1. **Diego:** responder os itens 27 a 43 abaixo. Os que destravam trabalho agora são o **28** (aplicar o ganho A do CI) e, só se ele quiser um pool maior, o **32** (porta da `DATABASE_URL`: só o Diego pode lê-la ou dizê-la; o valor completo é segredo).
2. **Diego confere as telas** pelo [[roteiro-de-conferencia-das-telas]] e devolve a lista numerada; Front e Back corrigem em PRs pequenos, em lote por tema (100 deploys por dia no Hobby).
3. **Orchestrator:** merge do #681 (esta daily); novo cronograma depois da nova data; limpeza final (revogar o token do GitHub, apagar segredos temporários) e dados de demonstração ao encerrar.
4. **Devops:** **banco de teste por agente** (README no #673 e seed do admin no #674 já entraram; o `carga-leve` zera `leguele_test` e falhou 3 de 6 vezes quando outros agentes usavam o mesmo banco); ler o cron de 27/12 às 07:23Z (Logs do leguele-api, filtrando `/cron/expirar-pedidos`; o painel Cron Jobs mostra só o status; o keep-alive ainda é hipótese); rondas só confiáveis com o Mac acordado ou com o monitor externo (item 30); anotar na [[checklist-producao]] o monitor quando existir.
5. **Spec:** conferir e corrigir o [[inventario-telas]] (rotas `/conta/dados-pessoais` e edição de endereço que o código tem); manter o [[mapa-do-projeto]] a cada nota nova.

## Pendências do Diego (nota "Decisões pendentes", itens 27 a 43)

- **27.** Teste de cadastro em produção: criar UMA conta nova no site publicado e dizer se concluiu (o `POST /me/profile` agora confere o usuário no Auth; rollback é um clique na Vercel).
- **28.** **Ganho A do CI pronto para aplicar** ([[ci-ganho-a-pronto]], filtro `^docs/`, fail-closed; o Reviewer achou um fail-open que já foi corrigido no #632). Workflow só ele cria.
- **29.** Sitemap só com `/termos` e `/privacidade`, por causa do age gate (decisão vetável do Orchestrator).
- **30.** Rondas cegas quando o Mac suspende: manter o Mac acordado (`caffeinate -i` ou Ajustes de energia), monitor externo ou aceitar.
- **31.** Falhas esporádicas do smoke: provável rede lenta e suspensão deste Mac; para descartar de vez, rodar o smoke de outra máquina ou usar o monitor externo.
- **32.** A porta da `DATABASE_URL` de produção **não foi verificada**. O valor completo da `DATABASE_URL` de produção é segredo na Vercel; só a porta importa (`:6543` em modo transação ou `:5432` em modo sessão), e só o Diego pode lê-la ou dizê-la: não consegui ler pelo painel (a linha de produção aparece como segredo). O pool foi decidido com **max 3 por segurança nos dois modos**, decisão vetável do Orchestrator, já na `main` (#651). Se o Diego quiser um max maior, precisa dizer a porta; só ele troca a variável.
- **33.** O portal "Supabase" do canvas está **deslogado**: sem o login, a ronda não consegue "Resume project" nem o Reviewer lê o uso; o login é só dele (ninguém usa a senha dele).
- **37 (vetável):** a11y do admin (#658): sem `role="alert"` nos erros de campo (`aria-describedby` e foco, igual aos formulários de cliente). A tela do admin não foi verificada no navegador (exige login): conferir salvando uma cerveja vazia e um ajuste sem motivo, com o foco no primeiro campo com erro (conferência visual do admin, só o Diego).
- **38 (vetável):** conferência visual do #662 (loja, conta, produto e nova senha): no navegador, um "Tentar de novo" do catálogo e de `/conta` (foco no `h1` e alerta só no texto, com o link fora) e a tela de nova senha com link inválido. O Front só testou em jsdom; não foi verificado em Chromium.
- **39 (vetável):** detalhe do pedido (LB-68, #665): a linha entre as etapas ficou verde até a atual, cinza depois e vermelha no cancelado, **sem o degradê verde para laranja do desenho** (pequeno, dá para fazer se o Diego quiser). O botão "Atualizar" é o da spec; o aviso "Pedido atualizado" (só aparece se o status mudou) é **texto proposto pelo Front**. Verificado em Chromium a 390 px.
- **40 (vetável):** miniatura e volume nos itens do pedido: o Back lê a cerveja **de hoje** (opção B, sem migration); se o admin trocar a foto ou corrigir o volume, os pedidos antigos mudam a apresentação (preço e nome seguem congelados). Congelar no pedido exige migration em produção, que é do Diego; só vale se o histórico fiel importar.
- **41 (vetável):** textos do frete grátis (#668): "Faltam R$ X para o frete grátis" e "Você ganhou frete grátis", propostos pelo Front/Orchestrator.
- **42 (vetável):** abas Ingredientes e Harmonização da ficha (LB-43): **não existe dado** no schema, na API nem no admin (só descrição e notas de sabor); sem Avaliações, as abas abririam vazias. Exige campos novos no cadastro (**migration em produção**, decisão do Diego) e o conteúdo de cada cerveja (marca). Recomendada: fazer depois, com os textos que ele ditar; a ficha segue como está. A banda não mexe nisso.
- **43 (vetável):** textos de **"Comprar novamente"** (LB-70: botão só em pedido entregue ou cancelado, soma à Geladeira, preço de hoje; #679, `1c34cf15`), de **categorias no admin** (LB-74: título "Nova categoria", botão "Criar categoria", "Salvar", "Apagar", "Manter" e as mensagens de erro) e da **busca** (LB-37: por nome e estilo; ingrediente não existe como dado). Todos propostos; recomendada: manter.
- **34 (resolvido, só registro):** o CI do #638 falhou por flake de rede do Docker no passo do Supabase local e passou ao repetir.
- **Antes (16 a 26, ainda abertas):** e-mail de contato da Privacidade, versão de aceite 2026-12-15, encerramento (apagar dados), contraste sobre foto, decisão visual de performance, conta do monitor, dependências adiadas, página offline; mais as do [[plano-de-encerramento]] (backup, aceite dos ADRs, origem do frete, token do GitHub, chapéu do avatar, "Retirada" e "R$ 150", logo e arte, piso de 9 px, moldura da Geladeira, fotos de rótulos).

## Ambiente e acessos

- Repositório principal em `~/leguele/lb-data-priv/Código` (`main`, só leitura); worktrees irmãos em `~/leguele/`; imagens em `~/leguele/lb-data-priv/Imagens`. Portais do Maestri: "Leguelé iPhone 390" = localhost, "Leguelé Android" = site publicado.
- Produção: site `leguele-web.vercel.app`, API `leguele-api.vercel.app` (Hobby, [[vercel-projetos-e-cron]]), Supabase `leguele-beer` (Free). Smoke fora do git em `~/leguele/scripts/smoke-producao.sh`.
- **Só o Orchestrator faz push e merge**; agentes não criam nem revogam tokens; nenhum agente entra no painel do Supabase com a credencial do Diego sem ordem dele.

## Regras permanentes (da ordem do redesign, seguem valendo)

- Cada PR em worktree próprio a partir da `origin/main`; PR que é base de outro não apaga a branch no merge (lição do #483, [[licoes-aprendidas]]); sem atribuição a IA; `git push origin <branch>`, nunca `git push HEAD`.
- Texto legal (`legal.ts`, Termos, Privacidade, Entregas) **intocado**, salvo ordem do Diego (a frase do ViaCEP entrou no #520); as pendências legais estão no fim de [[checklist-specs-vs-design]].
- O stash `obsidian` e `docs/.obsidian` são do Diego; nunca adicionar.
- Cabeçalho e barra: aguardar as variações do GPT para qualquer ajuste visual novo.
