---
status: rascunho
modulo: pedidos
card-notion: LB-70
prioridade: P2
criado: 2026-12-27
tags:
  - feature
  - mvp-mais
---

# Comprar novamente (LB-70)

> [!info] Mini-spec de decisão
> Escrita pelo Spec a pedido do Orchestrator (27/12). Cada ponto aberto traz as opções e a **recomendada**, para o Orchestrator aplicar como decisão vetável. Conferido contra a `main` com `rg` em 27/12. Design: **a tela aprovada do detalhe do pedido não tem o botão** ([[pedidos-cliente]], [[acompanhar-pedido]] o listam como fora); o botão e o texto abaixo são propostos.

## História de usuário

- **Como** cliente com um pedido anterior
- **Quero** repetir aquela compra com um toque
- **Para** não escolher tudo de novo

## O que já existe (conferido)

- O pedido guarda por item: `cervejaId`, `nome`, `precoCentavos` (congelado), `quantidade` e, desde o commit `4a4243a5`, `volumeMl` e `imagemUrl` **de hoje** (`itemDoPedidoSchema`).
- `POST /geladeira/validar` (público, não grava) recebe `[{ cervejaId, quantidade, precoVistoCentavos }]` e devolve os itens **ainda à venda**, com o preço atual, a quantidade reduzida ao disponível e os `ajustes` (`preco-mudou`, `quantidade-reduzida`, `indisponivel`), mais `quantidadeTotal` e `subtotalCentavos`.
- A Geladeira do site (`GeladeiraProvider`) guarda cervejas por `adicionar(cerveja, quantidade)`, com teto de **99 por item** e **50 itens**; uma soma que passa do teto é recusada **inteira** (sem adição parcial). Com conta, ela é gravada em `PUT /me/geladeira`.
- O detalhe do pedido é `components/pedidos/detalhe-do-pedido.tsx`. Os status são `aguardando-pagamento`, `pago`, `em-preparo`, `saiu-para-entrega`, `entregue` e `cancelado`.
- Cerveja nunca é apagada do banco (`onDelete: Restrict`), só desativada; id desconhecido na validação **não conferi** como é tratado: o teste da API deve cobrir.

## Cenários (recomendada)

```gherkin
# language: pt
Funcionalidade: Comprar novamente

  Cenário: Repetir um pedido com tudo disponível
    Dado um pedido "entregue" com 2 Maré Alta e 1 Rapadura Brown Ale
    Quando toco em "Comprar novamente" no detalhe do pedido
    Então as 3 unidades são somadas à minha Geladeira atual
    E vou para "/geladeira" vendo os preços de hoje

  Cenário: O preço mudou
    Dado que a Maré Alta custava R$ 32,00 no pedido e hoje custa R$ 35,00
    Quando toco em "Comprar novamente"
    Então a Geladeira mostra R$ 35,00 e o aviso de preço alterado que ela já usa

  Cenário: Parte dos itens saiu de venda
    Dado que a Umbu Gose está desativada ou sem estoque
    Quando toco em "Comprar novamente"
    Então as outras cervejas entram na Geladeira
    E vejo o aviso "Umbu Gose não está mais disponível"

  Cenário: Nada está disponível
    Quando toco em "Comprar novamente"
    Então fico no detalhe do pedido com "Nenhuma cerveja deste pedido está disponível agora."
    E a Geladeira não muda

  Cenário: Quantidade além do que cabe
    Dado que já tenho 98 unidades da Maré Alta na Geladeira
    Quando toco em "Comprar novamente" num pedido com 2
    Então entra só o que cabe (1) e vejo o aviso de quantidade reduzida

  Cenário: Falha de rede ou limite
    Dado que a API não responde ou responde 429
    Quando toco em "Comprar novamente"
    Então vejo o aviso em "role=alert" ("Não foi possível montar sua Geladeira agora." ou a mensagem de limite) e "Tentar de novo"
    E a Geladeira não muda
```

## Pontos de decisão

### 1. Somar ou substituir a Geladeira

- **A (recomendada):** **somar** à Geladeira atual. Nunca apaga o que o cliente já separou; é reversível pelo próprio cliente.
- B: substituir. Perde o que estava lá; **não recomendado**.

### 2. Onde fica o botão

- **A (recomendada):** só no **detalhe do pedido**, abaixo dos itens, como botão secundário (do `ui`), em qualquer pedido **menos** `aguardando-pagamento` (esse pede para continuar o pagamento, não repetir).
- B: também em cada card de "Meus pedidos". Mais toques e mais ruído; deixar para depois.

### 3. Texto (marca, vetável)

- **Recomendada:** "Comprar novamente". Avisos curtos como nos cenários acima.

## Regras de negócio

- O preço da compra nunca é reaplicado: vale o **preço de hoje** (a Geladeira já avisa a mudança).
- Frete, endereço e forma de pagamento **não** são copiados; o cliente refaz o "Finalizar pedido".
- Item fora de venda, sem estoque ou com quantidade reduzida segue o contrato de `/geladeira/validar`; o botão não inventa regra nova.
- Sem cupom e sem Clube (fora do MVP+ atual).

## O que falta fazer

| Parte | O que | Tamanho |
| --- | --- | --- |
| API | **nada novo**: usa `POST /geladeira/validar` (conferir o caso de id desconhecido) | zero |
| Web, lógica | função que adiciona **vários** itens validados à Geladeira, ajustando a quantidade ao que cabe (hoje `adicionar` recusa a soma inteira que passa do teto) | pequeno |
| Web, tela | botão no detalhe, carregando, avisos e erro | pequeno |
| Doc | atualizar [[pedidos-cliente]] e [[acompanhar-pedido]] (hoje listam como fora) | pequeno |

Total do card: 2 pontos (LB-70). **Precisa do Diego:** só o texto e o botão (marca), como decisão vetável.

## Fora de escopo

- Repetir endereço, frete ou pagamento; "assinatura" ou recompra automática.
- Botão em "Meus pedidos".

## Decisões relacionadas

- [[pedidos-cliente]], [[acompanhar-pedido]], [[geladeira]]
