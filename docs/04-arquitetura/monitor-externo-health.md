---
tipo: arquitetura
status: proposta
atualizado: 2026-12-24
---

# Monitor externo de `/health` e alerta semanal de pausa (proposta, 24/12/2026)

Em 24/12 a produção ficou fora do ar por horas: o Supabase Free pausou o projeto por inatividade e **nada avisou**; foi visto por acaso na ronda. O smoke dava 4 de 4 porque não tocava o banco (hoje ele inclui o `/health`, mas roda só a cada 30 minutos, num Mac que pode estar suspenso). Esta nota propõe um monitor gratuito que vigie de fora e um alerta semanal da pausa. Contexto em [[limites-e-custos-free]], [[observabilidade-producao]], [[runbook-de-incidentes]] e [[checklist-producao]].

> [!warning] Decisão do Diego
> Qualquer monitor externo exige **criar conta num serviço de terceiros**, e a conta é custo/conta nova (item 4 de "Decisões que são do Diego"). Nenhuma conta foi criada e nada foi configurado. Esta nota só prepara a decisão.

## O que monitorar

| Alvo | Método | Esperado | Por quê |
| --- | --- | --- | --- |
| `https://leguele-api.vercel.app/health` | GET, a cada 5 min | 200 e corpo com `"database":"up"` | Cobre API, função serverless e banco; devolve 503 com o banco fora |
| `https://leguele-web.vercel.app/boas-vindas` | GET, a cada 5 min | 200 | Site no ar (a home responde 307 para a maioridade sem o cookie; `/boas-vindas` dá 200) |

- Preferir um monitor que **procure a palavra `"database":"up"`** no corpo, e não só o código HTTP: assim o desvio "200 sem banco" também alerta. Se o serviço só checa código, o 503 do `/health` já cobre a queda do banco.
- Alertar por **e-mail do Diego**, com 2 falhas seguidas (10 min) para evitar alarme falso de um soluço.
- O `/health` faz um `SELECT 1` no Postgres a cada chamada: um monitor de 5 minutos (~288 por dia) também **gera atividade no banco**. Isso é um reforço provável contra a pausa, mas **não está provado** que conte (o fornecedor não lista quais eventos contam); **o cron diário não é garantia** (lição de 24/12: ele existia e o projeto pausou mesmo assim; ver [[limites-e-custos-free]]). A defesa é o conjunto: monitor externo (avisa da queda) mais o alerta semanal (pega o problema antes de o cliente ver).

## Opções de serviço gratuito

Limites do plano gratuito mudam: **conferir na página de preços de cada serviço antes de decidir**. O que segue é o que costuma valer, a validar.

| Opção | Intervalo no grátis (a conferir) | Alerta | Conta externa | Observações |
| --- | --- | --- | --- | --- |
| UptimeRobot | 5 minutos | e-mail e outros canais | sim | Procura palavra-chave no corpo; o grátis costuma ser para uso não comercial (serve a um portfólio sem fins lucrativos) |
| Better Stack (Uptime) | 3 a 5 minutos, poucos monitores | e-mail, Slack | sim | Página de status pública opcional |
| cron-job.org | até 1 minuto | e-mail na falha | sim | É um agendador de chamadas HTTP com aviso de falha, não um monitor completo; serve para chamar `/health` e avisar |
| Healthchecks.io (modo "dead man's switch") | espera um ping do nosso lado | e-mail se o ping **não chegar** | sim | Invertido: a API (ou o cron diário) avisa que está viva; bom para detectar cron silencioso, mas exigiria código (variável com a URL de ping) |
| GitHub Actions agendado | a cada 5 min no melhor caso (a fila atrasa) | e-mail de falha do workflow | **não** (já existe a conta do GitHub) | Precisa **criar workflow**, que é do Diego (o token de push não tem o escopo `workflow`), e GitHub desliga agendamento após 60 dias sem atividade no repositório |

**Recomendação:** UptimeRobot (ou Better Stack) com os 2 alvos acima, intervalo de 5 minutos e aviso por e-mail. É o caminho mais curto, sem código nem workflow. Se o Diego não quiser conta nova, a alternativa sem conta nova é o workflow agendado no GitHub (menos confiável no horário). Se escolher um serviço externo, registrar a escolha numa nota curta (vira ADR só se o log passar a sair do projeto, como diz [[observabilidade-producao]]).

## Passo a passo para o Diego (UptimeRobot como exemplo, ~10 min)

1. Criar a conta com o e-mail que ele lê (e confirmar o e-mail).
2. **Add New Monitor**, tipo HTTP(s) ou palavra-chave. URL do alvo 1 (`/health`), palavra `"database":"up"` (modo "deve existir"), intervalo 5 minutos.
3. Repetir para o alvo 2 (`/boas-vindas`, só código 200).
4. Em contatos de alerta, marcar o e-mail dele. Ativar a regra de 2 falhas antes de avisar, se a opção existir.
5. Testar: pausar o monitor e retomar, ou apontar um monitor temporário para uma URL inexistente e ver o e-mail chegar; apagar o temporário.
6. Avisar o Devops para anotar na [[checklist-producao]] que o monitor existe (só o nome do serviço, nunca a senha nem a chave de API do serviço).

Sem segredo no repositório: a conta e o e-mail ficam com o Diego.

## Alerta semanal da pausa do Supabase

Independe do monitor e cobre o risco principal (o monitor só avisa **depois** da queda). Toda **segunda-feira**, 5 minutos:

1. **Painel do Supabase, projeto `leguele-beer`:** status **Active** (não "Paused"); anotar o uso de banco (limite 500 MB; ver [[limites-e-custos-free]]).
2. **Vercel, `leguele-api`, aba Cron Jobs:** última execução do `/cron/expirar-pedidos` com status 200 (roda às 07:00 UTC; Hobby guarda pouco histórico). Se falhou ou não rodou por 2 dias, tratar como incidente.
3. **`GET /health` da API:** `database: up`.
4. **E-mail do Supabase (a conferir):** o fornecedor *pode* avisar por e-mail antes de pausar um projeto inativo, mas **isso não foi confirmado** (a conferir na documentação e nas configurações da conta). Se chegar um aviso, tratar como gatilho para gerar atividade (abrir `/health` ou o painel) no mesmo dia; **o alerta semanal não depende desse e-mail**: os passos 1 a 3 valem sozinhos.
5. Anotar o resultado na daily (uma linha). Quem faz: Devops na ronda de segunda; o Diego se não houver ronda.

## Se pausar de novo

[[runbook-de-incidentes]], seção "Projeto pausado": painel do Supabase > **Resume project** (ou "Restore project", conforme o texto do botão no painel; alinhado ao [[runbook-de-incidentes#3. Banco fora (Supabase)|runbook, seção 3.1]]) (alguns minutos, nada se perde), conferir `/health` e o smoke e anotar o horário e a causa. Projeto pausado por muito tempo pode deixar de ser restaurável pelo painel: por isso o backup semanal de [[backup-e-restauracao-supabase]].

## Resumo para decidir

| Pergunta | Resposta recomendada |
| --- | --- |
| Criar um monitor externo? | Sim, UptimeRobot ou Better Stack, 2 alvos, 5 min, e-mail (decisão e conta do Diego) |
| Precisa de código? | Não |
| Substitui o cron de manutenção e o alerta semanal? | Não substitui nada: o cron limpa pedidos vencidos e consulta o banco, mas não garante atividade (lição de 24/12). O monitor avisa da queda e o alerta semanal olha o painel antes da queda; os dois juntos são a defesa, e o cron fica como reforço |
