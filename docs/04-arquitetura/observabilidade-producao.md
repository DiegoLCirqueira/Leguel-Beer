---
tipo: arquitetura
status: proposta
atualizado: 2026-12-16
---

# Checklist de observabilidade em produção (logs e erros na Vercel)

Como saber, sem ferramenta paga, se o site e a API estão bem e o que houve quando algo quebra. Projetos `leguele-web` e `leguele-api` na Vercel Hobby ([[vercel-projetos-e-cron]]). Esta nota não guarda URLs de banco, chaves nem dados de clientes. Serviço externo novo (Sentry, Logtail, alertas pagos) é custo e conta: decisão do Diego (item 4 de [[ADR-016-ciclo-continuo-da-banda]]).

Legenda: **[x]** já existe no código ou na plataforma; **[ ]** falta (com dono sugerido).

## 1. O que já temos

- [x] **Logs em JSON de uma linha** (`AppLogger`: nível, hora, mensagem e contexto), `info` e `warn` em stdout, `error` em stderr; a Vercel os mostra em Logs do projeto, filtráveis por nível e texto.
- [x] **Erro 5xx é registrado** pelo filtro global com `requestId`, método, caminho e o **nome e o código** do erro, nunca a mensagem nem o corpo (a mensagem pode ter dado do cliente). Os outros logs da API seguem a mesma regra: só id do pedido e tipo do erro.
- [x] **`x-request-id`** em toda resposta (o do cliente, se for só letras, dígitos, `.`, `_` ou `-` e tiver até 128 caracteres, ou um UUID): quem relata um erro pode passar o id, e o log o acha. **Todo** log feito durante a requisição (inclusive falha de expiração, de e-mail e do cron) leva o mesmo `requestId`, sem a camada passá-lo; logs de boot não têm.
- [x] **Sem dado pessoal nos logs:** e-mail, telefone, endereço e corpo de requisição não são logados; o adaptador de e-mail de desenvolvimento loga só o assunto.
- [x] **Endpoints de saúde:** `GET /live` (o processo respondeu) e `GET /health` (consulta o banco; 503 se cair). Servem de alvo para monitor externo.
- [x] **Cron** (`/cron/expirar-pedidos`, 1 vez por dia no Hobby): falha por pedido é logada com o id e o tipo do erro; segredo ausente ou curto gera `warn` na subida; o keep-alive do Supabase registra `Keep-alive do Supabase` (alvo e status) ou `sem resposta` (aviso), nunca a chave nem a URL.
- [x] **Deploys:** a Vercel guarda o histórico e permite voltar ao deploy anterior (Instant Rollback) sem novo build.
- [x] **Em produção** o Swagger fica desligado e os erros não vazam stack ([[qualidade-compra]]).

## 2. Lacunas (propostas, em ordem de valor)

- [x] **Registro de 4xx relevantes na API** (Back, **feito no #533**): antes só 5xx entrava no log, e um aumento de 401, 403 ou **429** (limites por conta) era invisível. Agora cada uma gera um `warn` "Requisição recusada" com `requestId`, método, caminho e status. Proposta original: um `warn` por resposta 401/403/429 com `requestId`, método, **rota sem query string** e status, sem usuário nem corpo. Teste: o log não contém token, e-mail nem query.
- [x] **Caminho sem query string no log de erro** (Back, **feito no #533**): o filtro gravava `req.originalUrl`, que inclui a query (a busca do admin e o cursor da lista de pedidos); agora grava só o caminho da rota, com teste de `?busca=`.
- [ ] **Log de acesso resumido** (Back, opcional): método, rota, status e duração em milissegundos por requisição, para achar rota lenta. Em serverless, custa pouco; manter sem dado pessoal.
- [ ] **Erros do site** (Front): o Next.js registra erro de servidor no log da Vercel, mas **erro do navegador** (exceção em componente) não chega a lugar nenhum. Proposta mínima: `error.tsx` e `global-error.tsx` com mensagem útil e o `digest` do erro (o mesmo que aparece no log do servidor), sem enviar nada a terceiros.
- [ ] **Monitor de disponibilidade** (Devops, **decisão do Diego**: conta externa): um monitor gratuito chamando `GET /health` da API e a home do site a cada 5 minutos, com e-mail ao Diego. Sem ele, ninguém sabe que caiu até alguém abrir o site. Recomendação: sim, plano gratuito; o alvo é uma rota pública e sem dado.
- [ ] **Alerta de erro da Vercel** (Devops, painel): ligar as notificações de deploy com falha e de erro de função por e-mail (Settings → Notifications), o que é gratuito.
- [ ] **Cron que falha em silêncio** (Devops): no Hobby o cron roda 1 vez por dia e a Vercel mostra a execução em Cron Jobs; conferir toda semana que o status é 200 e que `falhas` é 0 na resposta (que traz também `expirados`, quantos pedidos esta varredura cancelou). Cada disparo deixa um log `info` "Cron de expiração concluído" com os dois números, mesmo quando nada venceu: a ausência desse log no dia é o sinal de que o cron não rodou.
- [ ] **Retenção de logs:** o Hobby guarda poucas horas de log em tempo real. Um erro de ontem pode já ter sumido. Para investigar depois, exportar o log relevante na hora do incidente (sem dado pessoal) para a daily.

## 3. Rotina de olhar (proposta)

| Quando | O que | Quem |
| --- | --- | --- |
| Depois de cada deploy de produção | `/live` e `/health` 200; Logs sem `error` novo nos 10 primeiros minutos | Orchestrator |
| Toda semana | Cron Jobs: última execução 200; Deployments: nenhuma falha sem tratar; uso do plano (limite de deploys e de funções) | Orchestrator |
| Ao relatar um problema | Pedir o `x-request-id` (ou a hora e a rota), achar o log, anotar causa na daily e lição em [[licoes-aprendidas]] | Quem recebeu o relato |
| Antes de migration em produção | Backup feito ([[backup-e-restauracao-supabase]]) | Orchestrator |

## 4. O que não faremos no MVP

Tracing distribuído, métricas customizadas, painel próprio de logs e envio de erro do navegador a serviço externo: custo e conta nova, e o volume não pede.

## Candidatos a ADR

Nenhum. Se o Diego aprovar um serviço externo de monitoramento, a escolha vira ADR (difícil de reverter se o log passar a sair do projeto).
