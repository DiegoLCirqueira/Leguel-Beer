---
status: pronto
modulo: admin
card-notion: LB-78
prioridade: P1
criado: 2026-12-27
tags:
  - feature
  - mvp-mais
---

# Pedidos em números no admin (LB-78)

> [!info] Escopo reduzido (ordem do Orchestrator, 27/12)
> O card pedia receita, ticket médio e gráfico. Aqui entram **só contagens**: pedidos por status e as 5 cervejas mais pedidas, em 7 ou 30 dias. **Sem faturamento e sem migration.** O cartão "Faturamento hoje" do Resumo ([[admin]], design de 29/11) não muda.

## História de usuário

- **Como** admin da Leguelé Beer
- **Quero** ver quantos pedidos há em cada status e quais cervejas mais saem
- **Para** saber o que preparar e o que repor

## Cenários

```gherkin
# language: pt
Funcionalidade: Pedidos em números

  Cenário: Pedidos por status nos últimos 7 dias
    Dado que hoje é 27/12/2026 em Maceió
    E que, dos pedidos criados de 21/12 a 27/12, 4 estão "Pago", 2 "Entregue" e 1 "Cancelado"
    Quando abro "/admin/numeros"
    Então vejo "7 dias" selecionado e "7 pedidos"
    E vejo os seis status, com "Pago 4", "Entregue 2", "Cancelado 1" e os outros com 0

  Cenário: Trocar para 30 dias
    Dado um pedido criado em 28/11/2026 e outro em 27/11/2026, e que hoje é 27/12/2026 em Maceió
    Quando toco em "30 dias"
    Então o pedido de 28/11 entra na contagem e o de 27/11 não

  Cenário: Limite do dia em Maceió
    Dado um pedido criado em 20/12 às 23:59 e outro em 21/12 às 00:00, no horário de Maceió
    E que hoje é 27/12/2026
    Quando vejo os últimos 7 dias
    Então só o pedido de 21/12 é contado

  Cenário: As 5 cervejas mais pedidas
    Dado que no período saíram 9 Maré Alta, 7 Cupuaçu Ale, 7 Avermelhou, 3 Umbu Gose, 2 Barra Nova e 1 Leguelé Kölsch em pedidos pagos
    E 20 Cajupá Sour em pedidos cancelados ou aguardando pagamento
    Quando abro "/admin/numeros"
    Então vejo, nesta ordem, Maré Alta 9, Avermelhou 7, Cupuaçu Ale 7, Umbu Gose 3 e Barra Nova 2
    E não vejo Cajupá Sour nem Leguelé Kölsch

  Cenário: Período sem pedidos
    Dado que não há pedidos no período
    Quando abro "/admin/numeros"
    Então vejo os seis status com 0 e "Nenhuma cerveja pedida neste período."

  Cenário: Quem não é admin
    Dado que entrei como cliente
    Quando abro "/admin/numeros" ou chamo "GET /admin/numeros"
    Então o site mostra "não encontrada" e a API responde 403 sem números
```

## Regras de negócio

- **Período:** os últimos N dias **contando hoje**, em dias de `America/Maceio`: 7 dias em 27/12 vai de 21/12 às 00:00 até agora. Só 7 e 30; o padrão é 7.
- **Pedidos por status:** pedidos **criados** no período, pelo status **atual**, nos seis status e na ordem do fluxo ([[pedidos-cliente]]). Status sem pedido mostra 0. O total é a soma dos seis.
- **Mais pedidas:** soma das **unidades** dos pedidos criados no período em Pago, Em preparo, Saiu para entrega ou Entregue. Aguardando pagamento e Cancelado não contam. Empate: ordem alfabética do nome. Até 5; com menos cervejas, mostra as que houver.
- **Nome da cerveja:** o atual do catálogo, agrupado pelo id. Cerveja desativada também aparece.
- **Nenhum valor em dinheiro** na tela nem na resposta da API, e nenhum dado do cliente.
- **Sem gráfico nem biblioteca nova:** número e, se o Front quiser, uma barra proporcional em CSS (`aria-hidden`).

## Tela

- Rota `/admin/numeros`, título "Pedidos em números", no layout atual do admin.
- **Entrada:** um link no fim do Resumo, junto de "Configurações de entrega". Não vira aba nova, porque o design aprovado tem quatro.
- **Período:** dois links, "7 dias" e "30 dias" (`?dias=30`), com o atual em `aria-current`. Valor inválido na URL mostra 7 dias.
- **Falha da API:** "Não foi possível carregar os números." com "Tentar de novo", como no Resumo.
- `23-painel-admin.png` foi aberto em 27/12 e **não tem dashboard**: mostra estoque, pedidos recentes e regras de entrega. Não há desenho do Diego para esta tela; segue o padrão dos cartões do Resumo.

## Contrato (proposta para o Back)

`GET /admin/numeros?dias=7|30`, só admin. Outro valor de `dias` responde 400; sem `dias`, vale 7.

```json
{
  "dias": 7,
  "totalDePedidos": 7,
  "porStatus": [{ "status": "pago", "quantidade": 4 }],
  "maisPedidas": [{ "cervejaId": "...", "nome": "Maré Alta", "unidades": 9 }]
}
```

O exemplo está resumido: `porStatus` traz sempre os seis status. Schema em `@leguele/shared`. A faixa de datas é calculada como em `PrismaAdminSummaryReader`, sobre `created_at`, que já tem índice.

## Seams de teste

- **API** (integração com banco real): os dois limites do período em Maceió, os seis status, os status que não contam nas mais pedidas, o empate e o corte em 5. Rota: 401, 403 e 400.
- **Tela** (componente): zeros, vazio, falha e período selecionado.

## Fatias

| # | Dono | O que entrega |
| --- | --- | --- |
| 1 | Back | Schema no shared, leitura e rota |
| 2 | Front | Tela e link no Resumo |

## Fora de escopo

- Faturamento, ticket médio, lucro, comparação com período anterior, gráfico, exportação e relatório mensal (LB-84).
- Assinantes do Clube (Pós-MVP).

## Decisões vetáveis

- Contar pelo status **atual**, e não por quando o pedido mudou de status.
- Link no Resumo em vez de quinta aba; nome "Pedidos em números".
- Se a exclusão de conta (LB-23) apagar pedidos, eles saem destas contagens.

Candidatos a ADR: nenhum.

## Decisões relacionadas

- [[admin]], [[pedidos-cliente]], [[mvp-corte]]
