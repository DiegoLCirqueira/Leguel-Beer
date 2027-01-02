---
status: aceito
aceito_em: 2027-01-02
data: 2026-12-16
tags:
  - adr
---

# ADR-025: Limites de requisição em memória, por instância

> [!info] Status
> **Proposto** (rascunho do Spec, 16/12/2026, para o Orchestrator e o Back confirmarem). Atende aos três critérios: difícil de reverter (trocar a contagem por um armazenamento compartilhado é serviço novo), surpreende quem lê o código (o "30 por minuto" não é 30 no total) e veio de um trade-off real (custo e conta nova contra proteção exata).
>
> Aceito em 02/01/2027 pelo Orchestrator, por delegação de Diego.

## Contexto

A API roda como função serverless na Vercel Hobby ([[ADR-002-hospedagem-api]], [[ADR-022-funcao-serverless-empacotada-com-esbuild]]). Há dois limites: o global por IP (`ThrottlerGuard`, 100 por minuto, teto de 1000 em produção) e o **por conta** (`AccountRateLimiter`: 30 por minuto nas escritas do admin, #524, e limites próprios nas de endereço e pedido). Os dois guardam a contagem num `Map` **na memória do processo** ([[qualidade-compra]], LB-111).

## Decisão

Manter os dois limites **em memória, por instância**, sem Redis nem outro armazenamento compartilhado. O número dito na spec ("30 por minuto") vale **por instância quente da função**, não no total.

## Por quê

- Um armazenamento compartilhado (Redis gerenciado, Upstash ou tabela no banco) é **serviço ou conta nova** e custo, que são do Diego (item 4 da política de autonomia), e o MVP não tem processos de longa duração nem Redis ([[ADR-002-hospedagem-api]]).
- O objetivo é frear rajada e proteger a cota do serviço de frete e o banco, não garantir o teto exato; com tráfego de portfólio, poucas instâncias atendem a mesma conta.
- Cada instância fria começa com contagem zero; aceitamos isso.

## Alternativas consideradas

- **Redis ou banco compartilhado:** teto exato entre instâncias, mas conta nova, latência a cada requisição e um ponto de falha a mais.
- **Limite só no proxy da plataforma:** o Hobby não oferece regra por conta.

## Consequências

- Quem lê um teste de limite não deve concluir que o teto é global; a spec e o log de 429 ([[observabilidade-producao]]) tratam o limite como sinal, não como garantia.
- Se entrar tráfego ou pedido real, reabrir: um ADR novo substitui este e escolhe o armazenamento (decisão do Diego, custo).
