---
status: aceito
data: 2026-12-14
tags:
  - adr
---

# ADR-024: Fluxo direto a Pagamento confirmado

> [!info] Status
> **Aceito** (decisão do Diego: ordem do Diego ao Orchestrator na virada de 14 para 15/12/2026: "siga com o recomendado", confirmando a opção A, que era a recomendada). Substitui o [[ADR-020-aviso-de-portfolio-no-pagamento]] **só no fluxo das telas de pagamento** (Pix, cartão e "Voltar"); o aviso de projeto sem fins lucrativos do 020 continua valendo.

## Contexto

O [[ADR-020-aviso-de-portfolio-no-pagamento]] mantém o pagamento só visual e manda pôr o aviso de portfólio e o botão "Voltar" em toda tela de pagamento (Pix, cartão, aguardando, expirado). Em 1/12 só "Pagamento confirmado" foi liberada; as demais telas ficaram sem reespecificação. O site já cria o pedido e o confirma pela rota do cliente `POST /me/pedidos/:id/confirmar-pagamento` (#476, #478).

## Decisão

"Finalizar pedido" ([[checkout]]) cria o pedido e o leva direto a "Pagamento confirmado" ([[pagamento]]). Não existem telas de Pix, cartão, boleto, "Pagamento em análise" nem "Pix expirado"; Cartão, Pix e Boleto são só o rótulo da escolha em "Pagamento (apenas visual)". O aviso de portfólio fica em "Pagamento confirmado". Sem gateway, cobrança, webhook nem dado de cartão.

## Por quê

- Dá a compra completa de ponta a ponta com o mínimo de telas, o que basta para um portfólio sem venda real.
- Evita construir telas que simulam uma lógica de pagamento que não existe.

## Alternativas consideradas

- **Manter as telas de Pix e cartão do 020:** mais fiel ao design aprovado, mas é trabalho de tela sem função e ainda sem reespecificação.

## Consequências

- Substitui o que o 018 e o 020 diziam sobre as telas de pagamento; o 020 segue valendo no resto (pagamento só visual e aviso de portfólio).
- As seções de Pix e cartão de [[pagamento]] seguem como histórico e só voltam se o Diego pedir.
