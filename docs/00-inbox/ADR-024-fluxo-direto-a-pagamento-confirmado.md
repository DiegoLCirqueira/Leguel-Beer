---
status: proposto
data: 2026-12-14
tags:
  - adr
---

# ADR-024: Fluxo direto a Pagamento confirmado

> [!info] Status
> **Proposto** (rascunho). Decisão do Orchestrator em 14/12, **vetável**; só vira ADR aceito, em `docs/03-decisoes/`, com a confirmação do Diego. Se aceito, atualiza o [[ADR-020-aviso-de-portfolio-no-pagamento]] (que mantém o [[ADR-018-pagamento-simulado]]); o 020 não é editado, vira `substituído` com link para este.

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

- Contraria o que o 018 e o 020 dizem sobre as telas de pagamento; o 020 passa a `substituído` se o Diego confirmar.
- As seções de Pix e cartão de [[pagamento]] seguem como histórico e só voltam se o Diego pedir.
