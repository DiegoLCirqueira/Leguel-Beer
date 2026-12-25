---
tipo: arquitetura
status: ativa
atualizado: 2026-12-16
---

# Limites e custos dos planos gratuitos (16/12/2026)

O projeto roda sem custo: Vercel **Hobby**, Supabase **Free** e GitHub Actions. Esta nota lista os limites que importam, o consumo medido em 16/12, o que fazer se algo chegar perto e o risco principal (a pausa do Supabase). Sem segredo, só números e nomes. Relacionadas: [[vercel-projetos-e-cron]], [[backup-e-restauracao-supabase]], [[runbook-de-incidentes]], [[observabilidade-producao]] e [[checklist-producao]].

> [!warning] Confira os números nos painéis
> Os limites vêm da documentação dos fornecedores na data acima e mudam. O consumo foi lido nos painéis em 16/12 (Usage da Vercel e do Supabase). Antes de decidir algo por esta nota, reconfirme o número no painel.

## Vercel Hobby

| Limite | Valor | Consumo em 16/12 | Se chegar perto |
| --- | --- | --- | --- |
| Deploys criados por dia (por conta) | 100 | alto: ~30 merges por dia nos 2 projetos já estouraram em 15/12; sem contador no painel | política de lotes e `ignoreCommand` (abaixo) |
| Cron | 2 jobs, no máximo 1 execução por dia cada | 1 job (`/cron/expirar-pedidos`, 07:00 UTC) | não subir a frequência no Hobby |
| Invocações de função | 1 milhão por mês | 1,6 mil em 30 dias | desprezível |
| Transferência de dados | 100 GB por mês | 73 MB em 30 dias | desprezível |
| CPU ativa das funções | 4 horas por mês | 4 min 48 s em 30 dias | desprezível |
| Transformação de imagens | cota mensal do plano | 50 | conferir se a home voltar a pedir muitos tamanhos |
| Uso comercial | proibido no Hobby | projeto de portfólio, sem pagamento real (ADR-020) | se virar loja de verdade, o plano pago é decisão do Diego |

**O que realmente aperta é o limite de deploys.** Em 15/12 a Vercel recusou deploys ("Deployment rate limited, retry in 24 hours"), inclusive os de produção. Defesas já aplicadas, em [[vercel-projetos-e-cron]]:
- só a `main` gera deploy (previews de branch desligados);
- `ignoreCommand` nos dois projetos: PR só de docs, testes, `.github` ou do outro app não constrói;
- política de lotes: mirar em até 25 merges de código por dia, parar merges não urgentes aos 60 deploys, reservar 15 para hotfix, um PR de docs por dia.
- O painel não mostra o contador. Conte pela lista de Deployments dos dois projetos (a lista mostra 20 por página) e anote na daily.

Alerta manual: a cada ronda, abrir a lista de deployments; se aparecer "rate limited" ou Error em commit de código, parar os merges não urgentes e avisar o Orchestrator.

## Supabase Free

| Limite | Valor | Consumo em 16/12 | Se chegar perto |
| --- | --- | --- | --- |
| Banco (Postgres) | 500 MB | 26,7 MB (6%) | ver "Se o banco crescer" |
| Armazenamento de arquivos | 1 GB (arquivo de até 50 MB; as fotos têm teto de 40 KB) | 0 GB | desprezível: 16 fotos de até 27 KB |
| Saída de dados (egress) | 5 GB por mês | 0 GB | desprezível |
| Usuários ativos por mês | 50 mil | 1 | desprezível |
| Projetos ativos | 2 por organização | a organização tem 3 (2 pausados, o `leguele-beer` ativo) | não ativar outro; liberar vaga é decisão do Diego |
| **Pausa por inatividade** | **projeto sem atividade por 7 dias é pausado** | ativo | ver o risco abaixo |
| Backup | **sem backup diário gerenciado nem restauração para um ponto no tempo** (isso é do plano pago) | ensaio de restauração em [[restauracao-do-supabase-passo-a-passo]] | backup manual semanal e antes de cada migration |
| Conexões | poucas no Free; a API usa pool pequeno | sem queixa | nada a fazer enquanto o tráfego for pequeno |

### Se o banco crescer

A tabela `orders` tem 0 linhas e o banco é quase só catálogo e perfis, então o crescimento esperado é lento. Se passar de ~70% (350 MB): ver quais tabelas pesam (`pg_total_relation_size`, só leitura), expurgar o que é descartável (`idempotency_keys` e reservas liberadas, ver [[auditoria-de-indices]]) e só então pensar em plano pago, que é decisão do Diego.

## RISCO PRINCIPAL: pausa do Supabase por inatividade

O plano Free pausa o projeto depois de cerca de 7 dias sem atividade. Pausado, o site e a API deixam de funcionar (a API responde 503 em `/health` com o banco fora). Nada se perde, e o painel tem "Restore project" (alguns minutos), mas a apresentação cairia.

**O cron diário mantém o banco ativo?** *(ver a correção de 24/12 logo abaixo: a resposta de 16/12 não se confirmou)* Conferido no código (`origin/main`, 16/12):
- `GET /cron/expirar-pedidos` roda 1 vez por dia às 07:00 UTC (`apps/api/vercel.json`).
- Com o segredo válido, o `ExpireDueOrders` chama `findDueOrderIds`, que faz um `SELECT` real em `orders` (`prisma.order.findMany`, em `prisma-order-repository.ts`). Ou seja, **o cron abre conexão e consulta o Postgres todo dia**, mesmo sem pedido nenhum, e o log grava "Cron de expiração concluído" com os números.
- **Sem o segredo (401), nada toca o banco.** O smoke e os testes de 401 não contam como atividade.
- `GET /health` também consulta o banco (`database: up`), então qualquer chamada a ele (monitor, ronda, visita) conta do mesmo jeito.

**O que não está provado:** a documentação do Supabase fala em "inatividade" sem listar exatamente quais eventos contam. Uma consulta SQL por conexão direta do Postgres é o mais provável de contar, mas **eu não consegui provar isso por teste** (não dá para esperar 7 dias nem forçar a pausa sem arriscar o projeto). Trate o cron como a defesa principal e os alertas abaixo como a segunda.

> [!danger] Correção de 24/12/2026: o cron NÃO é garantia
> Em 24/12 a produção ficou **sem banco**: `/health` com `database: down`, `/catalogo` com 500 (`PrismaClientKnownRequestError` P2039 nos logs da Vercel) e o endereço `lqbmhezmvmpyjhnyoadj.supabase.co` sem resolução de DNS (NXDOMAIN, enquanto `supabase.com` resolve), o que bate com **projeto pausado** (confirmado depois no painel, ver "Resolvido" abaixo). Passaram 8 dias sem commit nem tráfego desde 16/12, com o cron diário configurado. Ou o cron não rodou, ou rodou e a consulta não contou como atividade: **não sabemos qual**. O texto acima ("o cron mantém o banco ativo") era uma inferência do código e **não deve ser tratado como proteção**.
>
> Consequências para esta nota:
> - A defesa principal passa a ser **olhar o `/health`**: o smoke e as rondas precisam incluir `database: up` (o smoke antigo só testava `/live` e os 401, que não tocam o banco e passam com o banco fora).
> - Um monitor externo de `/health` a cada 5 minutos (decisão do Diego, conta externa) ou, no mínimo, um lembrete semanal de abrir o site e o painel do Supabase.
> - Depois de restaurar, olhar o histórico de execuções do cron no painel da Vercel e registrar aqui se ele rodou nos 7 dias antes da pausa.
> - **Resolvido em 24/12 às 21:57Z:** o painel confirmou "Project leguele-beer is paused" (retomável até 24/01/2028); o Orchestrator usou "Resume project" (entrando no painel pela sessão GitHub já aberta, com ordem do Diego) (o diálogo só avisa que os dados voltam ao ponto da pausa, sem custo), o projeto levou cerca de 4 minutos para subir, e `/health` voltou a `database: up`, com catálogo (16 cervejas), Geladeira e admin carregando e o smoke em 5 de 5 (agora com `/health`). Nada foi perdido. A produção ficou fora por um tempo que não dá para medir (a última checagem boa foi em 16/12).
> - **Prevenção hoje:** a ronda de 30 minutos lê o `/health` (que consulta o banco) todo ciclo e **pode ajudar** a manter o projeto ativo, mas isso é hipótese não provada (o cron também consultava o banco e não bastou) e depende do Mac ligado; a defesa real é o monitor externo gratuito, que não depende de máquina nenhuma.
> - Como agir: "Restore project" no painel do Supabase, conferir `/health`, o catálogo e o smoke ([[runbook-de-incidentes]]); se o projeto não voltar, o plano de [[restauracao-do-supabase-passo-a-passo]].

**Pontos frágeis do cron:**
- O cron só roda se o deploy de produção da API existir e a variável `CRON_SECRET` estiver certa; um deploy quebrado ou um rollback para antes do cron o silencia.
- No Hobby a execução pode atrasar dentro da hora. Um dia perdido não é problema; 7 seguidos é.
- A Vercel pode desativar cron de projeto pausado ou com falha repetida.

**Alertas manuais (a conferir):**
1. **Toda semana:** no painel da Vercel, projeto `leguele-api`, aba Cron Jobs: última execução com status 200 e `falhas` igual a 0 (também em [[checklist-producao]]).
2. **Antes de apresentar:** `GET /health` da API devolve `database: up`; abrir o Supabase e ver o projeto "Active" (não "Paused").
3. **Se ficar mais de 5 dias sem tráfego e o cron estiver falhando:** chamar `GET /health` à mão ou abrir o painel do Supabase para gerar atividade, e consertar o cron.
4. **Reforço sem custo (decisão do Diego, conta externa):** um monitor gratuito chamando `/health` a cada 5 minutos, já proposto em [[observabilidade-producao]], também mantém o banco ativo e avisa por e-mail se ele cair.
5. **E-mail do Supabase:** ele avisa antes de pausar; garantir que o e-mail da conta aceita mensagens do Supabase e é lido (Diego).

**Se o projeto pausar:** painel do Supabase, "Restore project", esperar subir, conferir `/health` e o smoke. O fornecedor só guarda o projeto pausado por um prazo (conferir no painel; passado o prazo, a restauração pelo painel deixa de existir): por isso o backup semanal de [[backup-e-restauracao-supabase]] importa.

## Consumo medido em 24/12/2026 (leitura dos painéis, às ~22h BRT)

Só leitura: Usage da Vercel (janela móvel de 30 dias, de 24/11 a 24/12), lista de Deployments dos dois projetos e Usage do Supabase. Nada alterado.

| Item | 16/12 | 24/12 | Limite do plano | Leitura |
| --- | --- | --- | --- | --- |
| Deploys no dia (API / site) | sem contador | **4 / 8** (lista de Deployments, só os de hoje) | 100 por dia | 12% do limite no dia mais cheio; sem "rate limited" nem Error |
| Invocações de função (30 dias) | 1,6 mil | **5,4 mil** | 1 milhão | 0,5% |
| Transferência de dados (30 dias) | 73 MB | **110,75 MB** | 100 GB | 0,1% |
| CPU ativa das funções (30 dias) | 4 min 48 s | **8 min 53 s** | 4 horas | 3,7% |
| Transformações de imagem (30 dias) | 50 | **74** (304 gravações e 93 leituras de cache; 0 imagens de origem "legacy") | cota mensal do plano (a conferir) | baixo; o #615 só troca as larguras geradas |
| Banco do Supabase | 26,7 MB | **26,58 MB** | 500 MB | 5,3%, estável |
| Saída de dados do Supabase | 0 GB | **0,001 GB** | 5 GB por mês | desprezível |
| Armazenamento / usuários ativos | 0 GB / 1 | **0 GB / 1** | 1 GB / 50 mil | desprezível |

**Nada chega perto de um limite.** Os números da Vercel subiram porque 24/12 teve mais deploys e mais ronda (smoke, `/health`, verificação pós-deploy), mas seguem abaixo de 4% do plano em tudo, e o que mais pesa continua sendo o limite de **deploys por dia** (12 de 100 hoje). O risco real do plano grátis segue sendo a **pausa por inatividade**, e não a cota (ver abaixo).

## GitHub Actions

Em repositório público os minutos de CI não têm limite prático; em privado o Free tem 2 000 minutos por mês. **A visibilidade do repositório não foi conferida**: confirmar (ver [[ci-ganhos-de-tempo]]). O agendamento do `audit` semanal, quando existir, é desligado pelo GitHub após 60 dias sem atividade no repositório (ver [[pnpm-audit-no-ci-passo-a-passo]]).

## Resumo do que olhar, e quando

| Quando | O quê | Quem |
| --- | --- | --- |
| A cada ronda (30 min) | Deployments da Vercel: Ready, sem "rate limited" | Devops |
| Toda semana | Cron Jobs da Vercel com 200 e `falhas: 0`; uso do Supabase (banco, saída) | Devops |
| Antes de apresentar | `/health`, projeto Supabase "Active", smoke | Devops |
| Banco acima de 70% ou projeto pausado | Orchestrator avisa o Diego (custo e conta são dele) | Orchestrator |
