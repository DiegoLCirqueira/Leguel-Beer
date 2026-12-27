---
tipo: arquitetura
status: proposta
atualizado: 2026-12-16
---

# Runbook de incidentes (produção na Vercel e no Supabase)

O que fazer, em ordem, quando algo quebra. Páginas relacionadas: [[vercel-projetos-e-cron]], [[observabilidade-producao]], [[backup-e-restauracao-supabase]]. Esta nota não guarda URLs de banco, chaves nem dados de clientes. Quem age em produção é o Orchestrator (com o Devops); o Diego decide o que é custo, conta, segredo ou ação irreversível ([[ADR-016-ciclo-continuo-da-banda]], itens 4 a 6).

## 0. Antes de tudo (vale para todos)

1. **Descobrir o que está fora**, com três chamadas (nesta ordem):
   - site: abrir a home de `leguele-web`;
   - API: `GET /live` de `leguele-api` (200 = o processo respondeu);
   - banco: `GET /health` da API (200 = a API fala com o banco; 503 = não).
2. **Ler o log** da Vercel do projeto que falhou, filtrando por erro, e anotar o `x-request-id` de uma resposta com erro ([[observabilidade-producao]]).
3. **Perguntar o que mudou:** o último deploy de produção, a última migration, a última troca de variável. Quase todo incidente é uma dessas três coisas.
4. **Não piorar:** nada de `db:reset`, de apagar projeto, de forçar vários redeploys seguidos nem de `force push`. Mudança de variável em produção é ação do Orchestrator, nunca escrita em nota, PR ou chat.
5. **Registrar** na daily: hora, sintoma, causa, correção e, se foi erro da banda, a lição ([[licoes-aprendidas]]).
6. **Antes de acusar a API, descartar o Mac do Devops:** ronda lenta, `time_total` absurdo (centenas ou milhares de segundos) ou **HTTP 000** com `/live` ok são **consistentes com o Mac suspendendo** (o relógio pula entre as chamadas): é uma inferência, não uma prova, e foi o que se viu em 26/12 (duas falhas do smoke assim, sem repetição). Regra: repetir a medição **uma vez**, agora, e só tratar como incidente se a repetição também falhar. Os scripts mostram `http=NNN`; 503 com corpo é resposta real da API, 000 é ausência de resposta.

## 1. Site fora (a home não abre ou dá erro 5xx)

| Sintoma | Causa provável | Ação |
| --- | --- | --- |
| Página de erro da Vercel logo depois de um deploy | Deploy com falha de execução (variável ausente, erro de código) | **Voltar ao deploy anterior** pela Vercel (Instant Rollback do projeto `leguele-web`); depois corrigir na `main` com PR e as duas revisões. |
| Home abre, mas listas e conta falham | A API ou o banco está fora (siga as seções 2 e 3) | Confirmar com `/live` e `/health`. |
| Admin vê **404** em `/admin` durante uma queda da API ou do Auth | **Fail-closed de propósito** do proxy do site: sem conseguir confirmar o papel (a consulta à API/Auth falhou), a área admin "some" (404) em vez de abrir; a sessão e a conta continuam válidas | Não é bug nem conta perdida. Resolver a queda (seções 2, 2.6 e 3) e **recarregar a página** depois que a API voltar. |
| Erro só ao entrar ou confirmar e-mail | Site URL e redirect do Supabase Auth não batem com o endereço do site | Conferir os dois no painel do Auth ([[vercel-projetos-e-cron]]). |
| 429 na tela ("Muitas tentativas") | Limite de requisições | Esperar 1 minuto; se for rajada de um IP, olhar o log de avisos 429 e decidir. |
| Nada abre, nem a página de erro da Vercel | Problema da plataforma | Conferir a página de status da Vercel; esperar; avisar o Diego se passar de 30 minutos. |

## 2. API fora (`/live` não responde ou dá 5xx)

1. **`/live` falha:** o deploy da API quebrou na subida (a API recusa subir com `WEB_ORIGIN` ou `SUPABASE_URL` inválidos, de propósito). Ler o log de subida; se foi o último deploy, **Instant Rollback** de `leguele-api`; se foi variável, corrigir a variável (ação do Orchestrator) e fazer redeploy da `main` uma vez.
2. **`/live` ok e `/health` 503:** a API está de pé e o banco não responde: siga a seção 3.
3. **Só uma rota falha com 500:** achar o `requestId` no log, ver o nome e o código do erro (a mensagem nunca é logada) e abrir a correção. Se for rota nova do último deploy, o rollback é o caminho rápido.
4. **Erros de CORS no navegador:** `WEB_ORIGIN` da API diferente da origem do site (precisa ser uma única origem https, sem barra final). Corrigir a variável.
5. **Pedidos aguardando pagamento não expiram:** o cron diário não rodou. Ver Cron Jobs do projeto da API (precisa de 200). Sem `CRON_SECRET` ele recusa tudo; a checagem no uso continua valendo, então o cliente não é prejudicado, só sobra pedido vencido na lista.
6. **Rotas autenticadas respondem 503 `AUTH_UNAVAILABLE`:** a API não conseguiu buscar o JWKS do Supabase Auth (3 s de prazo) e não tem chave em cache, então não dá para dizer se o token vale; ela responde 503 em vez de 401 de propósito. É falha do **Auth do Supabase** (ou da rede até ele), não do token do cliente: **o site não deve deslogar** a pessoa (só 401 desloga) e a conta continua válida. O que fazer: esperar o retry automático (depois de uma busca que falha, a API **não busca de novo por 3 s**; a **primeira requisição depois desses 3 s** refaz a busca) e conferir o `GET <SUPABASE_URL>/auth/v1/.well-known/jwks.json` (200 com chaves). Se persistir por minutos, ver o status do Supabase e o projeto no painel (pausado? seção 3.1). Quais pedidos recebem 401 e quais 503: **sem token, token malformado (não é JWT) ou algoritmo fora de ES256/RS256 = 401**, sem sequer tocar o JWKS; com o Auth fora do ar e **nenhuma chave em cache**, **qualquer JWT bem formado dá 503** (não há como validar a assinatura, então não se diz que é inválido).
7. **504 `FUNCTION_INVOCATION_TIMEOUT` sem `x-request-id`:** a função passou do `maxDuration` (**30 s**, `apps/api/vercel.json`; o padrão do Hobby com Fluid seria 300 s) e a **Vercel** cortou a requisição: a resposta vem da plataforma, sem o JSON nem o `x-request-id` da API. O **banco tem prazos do pool** (5 s para conectar, 8 s por consulta, ver a seção 3) e o `maxDuration` segue como **teto final** de uma consulta pendurada. Outros prazos já na main: `/health` 6 s, JWKS 3 s, e-mail de confirmação 5 s (`EMAIL_TIMEOUT_MS`), keep-alive do cron 5 s no total. O que fazer: nos logs da Vercel, filtrar a rota e o horário (a linha de timeout não traz `requestId`), ver qual dependência travou e seguir a seção 3 (banco) ou 2.6 (Auth). Uma rota que **sempre** passa de 30 s é bug a corrigir, não motivo para subir o teto. Dois casos que o corte de 30 s atinge de propósito:
   - **Criação de pedido:** a transação tem timeout de **15 s** e o caminho legítimo é **estimado em uns 20 s** (estimativa, não medição) com fila de criações e JWKS frio; acima de 30 s é banco lento demais. A transação não confirmada é desfeita (o pedido não existe); o cliente repete com a mesma `Idempotency-Key` e não duplica.
   - **Cron `/cron/expirar-pedidos`:** varre até **100 pedidos em sequência** (`DUE_ORDERS_BATCH_SIZE`). Com o banco muito lento pode ser cortado em 30 s: o que já expirou **fica gravado** (cada pedido é uma operação própria e idempotente) e o resto sai na **próxima varredura** (a checagem no uso continua valendo, então o cliente não é prejudicado). Não precisa reexecutar à mão. **Como ler:** o log "Cron de expiração concluído" traz `expirados`, `falhas`, `processados` e `duracaoMs`. Onde ler: **Logs** do projeto `leguele-api` na Vercel, filtrando pelo caminho `/cron/expirar-pedidos` ou pela mensagem "Cron de expiração concluído" (o painel **Cron Jobs** mostra só o status 200, não esses números). Sinal que o log realmente dá: `processados` = 100 (lote cheio, `DUE_ORDERS_BATCH_SIZE`; pode haver mais pedidos vencidos) ou `duracaoMs` perto de 30000 significa que o backlog pode não caber: levar ao Diego (lote menor ou 2x por dia, decisão de custo e produto). `duracaoMs` mede o handler inteiro, que roda o keep-alive do Supabase em paralelo (até 5 s), então vale o maior dos dois (varredura ou keep-alive), não só a varredura. **Log ausente no dia:** pode ser corte de 30 s, mas confira antes se foi 401 (`CRON_SECRET`) e o painel **Cron Jobs** (500 antes do fim, ou cron não disparado). O limiar fino de `processados` ainda não tem base medida (só a criação de pedido foi medida, ordem de dezenas de ms no `carga-leve` com banco local; a expiração por pedido não): **a calibrar com a primeira execução real** (o Devops mede em 27/12 07:23Z e propõe o número).
8. **503 `STORAGE_UNAVAILABLE` ao enviar a foto de uma cerveja (admin):** o armazenamento de fotos (Supabase Storage) não está disponível. São duas causas: **(a)** o Storage **não respondeu em 4 s** (cada chamada tem esse prazo; uma publicação faz até 3 em sequência, no máximo 12 s) ou a rede até ele caiu; **(b)** a API está **sem configuração** do Storage (faltam `SUPABASE_URL` ou `SUPABASE_ANON_KEY`; variável é ação do Orchestrator, seção 0). O que fazer: **reenviar a foto** (o caminho de envio vale uma vez e já foi gasto; o admin escolhe o arquivo de novo, ~40 KB). Se repetir, abrir o projeto `leguele-beer` no painel do Supabase (Storage, e se está **Paused**: seção 3.1) e conferir `SUPABASE_URL`/`SUPABASE_ANON_KEY` da API. De onde vem o 503: da **1ª chamada** (ler o envio: o caminho já foi gasto e **nada foi publicado**) ou da **2ª** (publicar: idem; raro, se o publish estourar depois de gravar pode sobrar **1 arquivo público órfão**, ~40 KB, que não atrapalha). A **limpeza do envio** (apagar o arquivo do bucket privado) é *best-effort* e **não vira 503**, **também no caminho de foto inválida** (o admin continua vendo `INVALID_PHOTO`, 422): se falhar, o log traz o aviso `Falha ao apagar o envio da foto` e sobra o arquivo no bucket **privado** `cervejas-envio` (~40 KB, ou o tamanho do arquivo inválido enviado; limpeza manual no painel do Supabase, sem pressa). Na publicação normal a cerveja recebe a foto do mesmo jeito. Esta falha só afeta o **envio** de foto pelo admin; carrinho e pedidos não passam pelo Storage (as fotos já publicadas são links públicos do Storage: se elas não carregam, é o Storage fora, mesma checagem do painel).

## 3. Banco fora (Supabase)

1. **`/health` 503 com `database: down`:** o `/health` desiste da consulta em **6 s** (acima dos 5 s de conexão do pool, para a conexão fria caber) e responde 503 (antes pendurava até o limite da função), então 503 significa "o banco não respondeu em 6 s", não "a API caiu" (`/live` segue 200). Abrir o projeto `leguele-beer` no painel do Supabase:
   - **Paused:** **Resume project** (ou Restore project), seção **3.1**;
   - **Active:** olhar o pool e a conexão: o primeiro `/health` depois de inatividade pode dar 503 por conexão morta no pool (a instância serverless congela); repetir **uma vez** depois de alguns segundos. O `/health` registra um aviso "Consulta do /health lenta ou com falha" (só `desfecho` prazo/erro/lenta, `duracaoMs`, `instanciaFria` e o nome do erro, sem segredo): `instanciaFria: true` é o **primeiro `/health` da instância** (pode ser conexão fria: TLS e autenticação) e `false` **não descarta** conexão morta de uma instância reaproveitada depois de congelar; também pode dar `true` numa instância com o pool já quente por outras rotas. É só uma pista: confirme pelo horário e pela ociosidade. Depois do corte de 6 s a conexão da consulta segue até o `query_timeout` de 8 s, então um `/health` martelado pode segurar 1 conexão do pool por mais 2 s. Se o 503 persistir com o projeto Active, ver o log da Vercel (erro de conexão ou de timeout) e a `DATABASE_URL`/pooler (variável é ação do Orchestrator, seção 0). O monitor externo só alerta com 2 falhas seguidas ([[monitor-externo-health]]).
2. **Projeto pausado** (o plano Free pausa por inatividade): seguir a seção **3.1** abaixo (aconteceu em 24/12); leva alguns minutos; nada se perde. É a causa mais provável depois de semanas sem uso. Para evitar, o monitor de disponibilidade de [[observabilidade-producao]], que chama `/health` (consulta o banco), **pode** evitar a pausa (hipótese não provada; o cron diário também consultava o banco e não bastou); confirmar a regra de pausa no painel.
### 3.1 Projeto pausado (Supabase Free)

Aconteceu em 24/12/2026 (ver [[2026-12-24]]): o Free pausou o `leguele-beer` depois de cerca de 8 dias sem atividade, mesmo com o cron diário.

**Sintoma (todos juntos):**
- `GET /health` da API com `database: down` (e `status: error`); `/live` continua 200.
- O site mostra "Não foi possível carregar o catálogo agora"; as rotas da API que usam o banco (ex.: `/catalogo`) dão 500, e o log da Vercel trouxe (observado em 24/12) `PrismaClientKnownRequestError` com código **P2039**; não use o código Prisma sozinho como critério: o critério é `/health` com `database: down` mais NXDOMAIN.
- **DNS do host do projeto do Supabase dá NXDOMAIN** (`nslookup <host da SUPABASE_URL>`, `<ref>.supabase.co`; o pooler da `DATABASE_URL` pode continuar resolvendo com o projeto pausado; use só o host, nunca a senha nem a URL inteira). É o que separa a pausa de uma queda de rede ou de pool.
- Não há deploy novo nem erro de variável; o smoke antigo passava.

**Passos:**
1. Confirmar o sintoma acima (`/health`, log da Vercel, `nslookup` do host).
2. No painel do Supabase (`supabase.com/dashboard`), abrir o projeto `leguele-beer`: ele aparece como **Paused**. Clicar em **Resume project** (em alguns painéis o botão se chama "Restore project"). Quem faz: o Diego ou quem ele autorizou com acesso à conta; **ninguém entra com a credencial dele sem ordem** (item 6 da política).
3. Esperar alguns minutos até o projeto ficar "Active" (o DNS volta junto). Sem custo e **sem perda de dados**.
4. Conferir `GET /health` com `database: up`. Em 24/12 voltou na mesma versão, **sem redeploy**; só faça redeploy se, depois de 10 minutos, o banco responder e a API continuar com erro.
5. Rodar o `~/leguele/scripts/smoke-producao.sh` (inclui o `/health` com banco) e abrir o catálogo no site.
6. Registrar na daily: hora do início, hora da volta e há quantos dias o projeto estava sem atividade.

**Prevenção:** o cron diário **não basta** ([[licoes-aprendidas]], 24/12). Opções: monitor externo gratuito chamando `/health` a cada 5 minutos ([[observabilidade-producao]], decisão do Diego, conta externa), ou conferir o projeto "Active" a cada poucos dias; ver também [[limites-e-custos-free]]. Projeto pausado por muito tempo pode deixar de ser restaurável pelo painel: por isso o backup ([[backup-e-restauracao-supabase]]).

3. **Muitas conexões ou lentidão:** a API usa o Prisma com um **pool de 3 conexões por instância** (`apps/api/src/common/prisma/pool-config.ts`), com prazos: **5 s** para conectar ou esperar vaga no pool, **8 s** por consulta e **5 s** (`maxWait`) para abrir a transação do pedido. Sintomas, no log da Vercel (o log traz só o `name` e, quando existe, o `code` do erro; **a mensagem não é logada**):
   - **503 `ORDER_BUSY` em `POST /me/pedidos`** com o aviso "Criação de pedido ocupada" (antes era 500 "Erro não tratado" com `P2028`, *Unable to start a transaction in the given time*): a fila passou de 8 s ou a transação não achou vaga em 5 s;
   - **erro genérico `Error` sem código** em `/me/pedidos` ou em rotas lentas: **suspeita** de timeout do pool (5 s) ou da consulta (8 s). Os erros do `pg` saem todos iguais (`Error`, sem `code`), então o log **não distingue** um do outro; confirmar pelo **tempo da resposta** (perto de 5 s ou 8 s) e pelo painel do Supabase. Só o `ORDER_BUSY` (fila ou `P2028`) é identificável pelo log;
   - `/health` **503 com o projeto Active** (não pausado): a consulta do `/health` ficou sem vaga ou sem resposta em 6 s.

   **Regra:** as **criações de pedido são serializadas por instância** (1 por vez, na ordem de **dezenas de ms** por pedido, medido no `carga-leve` com banco local: p50 de ~60 a 80 ms, p95 de ~110 ms; em produção o banco está mais longe; o limite sai de `maxConcurrentCreations`, que é `floor((max-1)/2)`). As **outras rotas da mesma instância dividem as mesmas 3 conexões** (consultas de até 8 s) e podem esgotar o pool e dar `P2028` na criação mesmo com o `/health` de **outra** instância em 200. Por isso: **primeiro olhe se há rota lenta na mesma janela** (log da Vercel, por horário); **sem isso, com o banco saudável, trate como bug** e abra correção com o `requestId`. Com o banco lento, a fila de criações espera no máximo **8 s** (`ORDER_QUEUE_TIMEOUT_MS`) e o pior caso de uma criação é 8 + 5 (`maxWait`) + 15 (transação) = **28 s**, abaixo dos 30 s do `maxDuration`. Passou do prazo, ou o `P2028`, o cliente recebe **503 `ORDER_BUSY`** ("Muitos pedidos agora, tente de novo"), com aviso enxuto no log ("Criação de pedido ocupada"); o checkout mostra a mensagem genérica "Não foi possível finalizar o pedido agora. Tente de novo.", mantém o carrinho e reaproveita a `Idempotency-Key`, então o retry não duplica (o código `ORDER_BUSY` serve ao log e ao diagnóstico). Se ainda assim a Vercel cortar em 30 s (504, item 2.7), a `Idempotency-Key` protege o retry do mesmo jeito. **O pior caso de 28 s é depois da autenticação (JWKS até 3 s)**: só conta a criação e não inclui o JWKS frio: o pior caso teórico (3 + 8 + 5 + 15 = 31 s) só ocorre com o Auth lento **e** o banco degradado ao mesmo tempo, e o 504 da Vercel é coberto pela `Idempotency-Key`; se o log mostrar isso, reduzir a fila para 6 s (decisão do Orchestrator, vetável). **Limiar (critério do Devops, não medido em produção):** no log da Vercel, filtrar pela mensagem "Criação de pedido ocupada"; em dia normal é **zero** (uma criação leva dezenas de ms e a fila fica vazia): 1 ocorrência isolada é rajada, ignorar; 3 ou mais em 5 min, ou repetição em dias seguidos, é banco ou pool lento: seguir **Reports > Database** no Supabase e os itens 2.7 e 3.3.

   **O que fazer:** abrir o projeto `leguele-beer` no painel do Supabase, **Reports > Database** (consultas lentas, conexões em uso); **esperar a fila esvaziar** e **não reexecutar em massa** (cada retry soma uma criação à fila); conferir se há um laço de chamadas no log. **Subir o `max` do pool só com decisão** (limite de conexões do pooler do Free, a conferir no painel): ao mudar `max`, o limite de criações acompanha pela fórmula. **Nota:** a porta da `DATABASE_URL` (6543, modo transação, ou 5432, modo sessão) é parte de um segredo e **não foi verificada**; ela decide quantas instâncias o pooler aguenta (modo sessão: cada conexão do pool ocupa uma do pooler). Variável de produção é ação do Orchestrator (seção 0).
4. **Migration quebrou algo:** não desfazer à mão. Voltar o **código** ao deploy anterior (rollback) e decidir com o Diego; migration destrutiva ou reversão é item 5 da política. Por isso o backup vem antes de toda migration.
5. **Dados perdidos ou corrompidos:** parar as escritas se possível e seguir [[backup-e-restauracao-supabase]] (projeto novo, sem apagar o antigo).
6. **Auth fora (ninguém entra):** conferir `SUPABASE_URL` e a chave anônima nas variáveis do site e da API e o Site URL do Auth; a API recusa token inválido com 401 (aviso no log).

## 4. Limite de deploys da Vercel (plano Hobby)

Já aconteceu em 15/12: deploys de preview de branch estouraram o limite diário e o deploy de produção ficou bloqueado até o limite liberar ([[licoes-aprendidas]]).

1. **Sintoma:** o deploy da `main` fica recusado com mensagem de limite; o site e a API **continuam servindo o último deploy**, então não é uma queda, é uma fila parada.
2. **Prevenção (já ligada, #512):** previews só da `main` (`git.deploymentEnabled`) e `ignoreCommand`. Não reabrir previews de branch.
3. **O que fazer:** **não forçar redeploys** (cada tentativa gasta limite). Esperar o reinício do limite diário (conferir a hora no aviso da Vercel), juntar os merges pendentes em poucos deploys e só então mergear.
4. **Urgência:** se um conserto não pode esperar, o **rollback** para um deploy anterior não gera build novo; é a saída para sair de um deploy ruim. Subir código novo exige limite: avisar o Diego, que decide entre esperar ou o plano pago (custo, item 4).
5. **Depois:** anotar na daily quantos deploys foram feitos e por quê.

## 5. Contatos e responsabilidades

| Quem | Faz |
| --- | --- |
| Orchestrator | Diagnóstico, rollback, variáveis, redeploy, aplica migration e backup com ordem do Diego |
| Back, Front, Devops | Corrigem o código na `main` por PR (duas revisões), sem push direto |
| Diego | Decide custo (plano pago), credenciais, apagar ou criar projeto e migration destrutiva |

## 6. Exclusão de conta pedida por e-mail (prazo: 15 dias)

Não é incidente, mas a Política de Privacidade promete o procedimento ([[termos-privacidade]]; lacuna 3 de [[auditoria-lgpd]]). Não há botão nem rota: é manual, **pelo Diego ou por quem ele autorizar** com acesso ao painel do Supabase (decisão de acesso é dele). Este roteiro só descreve; nada foi rodado em produção.

**Por que não basta apagar o perfil:** `orders.profile_id` é `onDelete: Restrict` ([[auditoria-lgpd]], seção 2), então o `DELETE` do perfil falha enquanto houver pedido. Já `addresses`, `fridges` (e `fridge_items`) e `idempotency_keys` saem em cascata. Apagar o **pedido** leva junto, em cascata, itens, histórico, reservas, pagamentos e marcas de pagamento; `stock_movements` só perde o vínculo (`order_id` vira nulo). A cópia de nome, telefone e endereço mora no próprio pedido, por isso ele também precisa sair (ou ser anonimizado).

**Decisão padrão (portfólio, sem venda real): apagar os pedidos da conta**, não anonimizar. Anonimizar não destrava o `Restrict` (o pedido continua preso a um `profile_id`) e só faria sentido com perfil-coringa, que não vale a pena sem obrigação fiscal de guardar a venda. Se o Diego preferir guardar os pedidos, é decisão dele e muda o roteiro.

**Passos (ordem importa):**
1. **Confirmar quem pede:** a resposta tem de vir do **e-mail da conta** (ou o titular prova o acesso a ele). Responder dentro de 15 dias, registrando só a data do pedido (nunca o e-mail na daily nem no PR).
2. **Achar a conta, só leitura:** no editor SQL do painel, `select id, email, role from profiles where lower(email) = lower('<e-mail>');`. Confirmar **uma** linha e `role = 'CUSTOMER'` (**nunca** excluir admin por este roteiro). Anotar o `id` (é o mesmo `id` do usuário no Supabase Auth).
3. **Ver o que existe:** `select status, count(*) from orders where profile_id = '<id>' group by 1;`. Se houver pedido **aguardando pagamento ou pago e não entregue**, resolver antes (cancelar pelo `/admin`, para devolver o estoque reservado) e avisar o cliente.
4. **Remover o usuário do Supabase Auth primeiro** (painel, Authentication > Users, abrir pelo e-mail > Delete user): corta novos logins e a renovação da sessão. O token já emitido continua válido por até ~1 h (3600 s no local; confirmar em produção), mas **não recria o perfil**: desde o #616 o `POST /me/profile` consulta `auth.users` e responde 401 `ACCOUNT_NOT_FOUND` para conta já removida do Auth. Sem a chave de serviço em nenhum comando.
5. **Apagar os dados do banco numa transação**, trocando `<id>`:
   ```sql
   begin;
   delete from orders   where profile_id = '<id>' returning id;   -- lista os pedidos apagados
   delete from profiles where id         = '<id>' returning id;   -- tem de voltar exatamente 1 linha
   -- o editor não mostra contagem: conferir as linhas devolvidas; só então:
   commit;  -- zero ou mais de 1 perfil, ou pedido inesperado: rollback;
   ```
6. **Conferir:** `select count(*) from profiles where id = '<id>';` e `select count(*) from orders where profile_id = '<id>';` devolvem 0; o e-mail não aparece mais em Authentication > Users. Conferir de novo o perfil **no dia seguinte**; ele não deve reaparecer (a janela do JWT está fechada pelo `ACCOUNT_NOT_FOUND`). Se reaparecer, tratar como defeito (a API em produção está sem o #616?) e repetir o passo 5.
7. **Responder ao titular** que a conta e os pedidos foram excluídos e registrar na daily só "pedido de exclusão atendido em <data>", sem e-mail, nome nem `id`.

**O que fica de propósito:** `payment_events` guarda só `gateway_event_id` e `gateway_payment_id`, sem pedido (`order_id` vira nulo) e sem dado pessoal; não é apagado, por design de idempotência (o mesmo aviso do gateway não pode ser processado duas vezes).

**O que não precisa limpar:** os logs da API não registram dado pessoal ([[observabilidade-producao]]) e guardam poucas horas no Hobby; não há arquivo do cliente no Storage (só fotos de cerveja do admin). **Atenção:** dumps de backup feitos antes ainda têm os dados ([[backup-e-restauracao-supabase]]); dizer isso ao titular, ou apagar os dumps antigos, é decisão do Diego.

## Candidatos a ADR

Nenhum: é procedimento operacional e reversível.
