---
status: pronto
modulo: pedidos
card-notion:
prioridade: P1
criado: 2026-11-27
issues:
  - "#108 LB-67"
tags:
  - feature
---

# Detalhe do pedido (Acompanhar pedido)

> [!info] Origem
> Ordem do Diego em 27/11: completar todas as telas, inclusive a tela 09 do design (`Imagens/figma/telas/09-acompanhar-pedido.png`), que [[pedidos-cliente]] deixara fora (linha do tempo, LB-68, MVP+). Esta spec a traz para o MVP, **sem tempo real** (LB-69 segue Pós-MVP): a tela lê o pedido ao abrir. Ela muda duas decisões de [[pedidos-cliente]]: em "Meus pedidos" os pedidos que não estão "Aguardando pagamento" passam a ser tocáveis e levam a esta tela; e a tela 09 sai do "Fora de escopo". O resto de [[pedidos-cliente]] vale como está.

## História de usuário

- **Como** cliente
- **Quero** abrir um pedido e ver em que etapa ele está
- **Para** saber se já foi preparado, saiu para entrega ou chegou

## Cenários

```gherkin
# language: pt
Funcionalidade: Detalhe do pedido

  Cenário: Pedido em preparo
    Dado um pedido meu "Em preparo"
    Quando abro o pedido em "Meus pedidos" ou em "Minha Conta"
    Então vejo o título "Detalhe do pedido", o número, a data e hora e o selo "Em preparo"
    E vejo as 5 etapas com "Aguardando pagamento" e "Pago" concluídas, "Em preparo" atual e "Saiu para entrega" e "Entregue" por vir

  Cenário: Itens, valores, entrega e pagamento
    Dado um pedido meu com 3 itens, subtotal de R$ 96,60, frete de R$ 0,00 e total de R$ 96,60
    Quando abro o pedido
    Então vejo os itens com imagem, nome, "600 ml • 2 un" e preço da compra, o subtotal, o frete e o "Total do pedido"
    E vejo o "Endereço de entrega" guardado no pedido
    E não vejo número, validade nem "final" de cartão
    E se o pedido for de retirada, o cartão de entrega mostra só "Retirada", sem endereço

  Cenário: Confirmar o pagamento de um pedido aguardando
    Dado um pedido meu "Aguardando pagamento"
    Quando abro o pedido e toco em "Confirmar pagamento"
    Então o pedido passa a "Pago", a linha de etapas avança e o botão "Confirmar pagamento" some
    E nenhum valor é cobrado (pagamento só visual)

  Cenário: Pedido cancelado
    Dado um pedido meu "Cancelado"
    Quando abro o pedido
    Então vejo o selo "Cancelado" em vermelho, as etapas até ali e a etapa final "Cancelado", sem o motivo do cancelamento
    E não vejo o botão "Confirmar pagamento"

  Esquema do Cenário: "Confirmar pagamento" fora das regras
    Dado <situacao>
    Quando toco em "Confirmar pagamento" ou repito a chamada à rota do cliente ([[pagamento]])
    Então <resultado>

    Exemplos:
      | situacao                                              | resultado                                                              |
      | um pedido de outro cliente                            | "Página não encontrada" (404) e nenhum dado do pedido                   |
      | um pedido que já está "Pago"                         | 200, sem novo efeito, e o botão não aparece                            |
      | um pedido "Em preparo", "Saiu para entrega", "Entregue" ou "Cancelado" | 409, o pedido não muda e o botão não aparece                    |
      | um pedido "Aguardando pagamento" com a validade vencida | o pedido é cancelado, 409 e vejo "Cancelado"                          |
      | um duplo toque no botão                               | o pedido fica "Pago" uma só vez, sem baixa dupla de estoque nem da Geladeira |

  Cenário: Voltar aos pedidos
    Dado que estou no detalhe de um pedido
    Quando toco em "Voltar aos pedidos"
    Então abro "Meus pedidos"
```

## Regras de negócio

> [!info] Fase 2 liberada pelo Diego em 1/12
> Design: `Imagens/design correto/detalhe_pedido_correto.png`, que **prevalece sobre o texto de 27/11** desta spec (o título agora é "Detalhe do pedido", as etapas são 5 e há o botão "Confirmar pagamento"). O desenho traz o cabeçalho e a barra antigos (4 abas, Geladeira no topo): **valem os de [[layout-loja]]** (3 abas; sem aba ativa).

- **Rota** `/conta/pedidos/[id]`, aberta tocando em qualquer pedido de "Meus pedidos" ([[pedidos-cliente]]) ou de "Pedidos recentes" em [[conta]], **inclusive "Aguardando pagamento"** (que antes abria a tela de pagamento; essa saída deixa de valer). Exige conta. Título **"Detalhe do pedido"** em script ("pedido" em verde-limão) com o ícone de prancheta e o texto "Acompanhe o andamento do seu pedido."
- **Cartão do pedido:** "Pedido N° #LB…", a data e hora de criação (mesmo formato de [[pedidos-cliente]]) e o selo do status em cor.
- **Etapas** (5, em linha, com ícones; design de 1/12): "Aguardando pagamento", "Pago", "Em preparo", "Saiu para entrega" e "Entregue". As concluídas em verde com visto e a linha verde entre elas, **a atual com destaque** (círculo grande lima), as por vir apagadas. Sem textos descritivos nas etapas (o design não os traz; os de 27/11 saem). A atual é a última concluída. O histórico de status com data continua disponível na leitura do pedido, mas a tela não o mostra por etapa.
- **Cancelado:** as etapas até onde chegou e, no fim, "Cancelado" em vermelho; o motivo é interno e **nunca** aparece ao cliente ([[admin]]).
- **"Itens do pedido":** por item, miniatura da garrafa (a imagem padrão se faltar), nome, "volume • N un" e o preço da linha, **como gravados na compra** (snapshot de [[pedidos-cliente]]).
- **Valores:** "Subtotal", "Frete" ("R$ 0,00" ou "Grátis", como em [[pedidos-cliente]]) e "Total do pedido" em destaque; sem cupom.
- **"Endereço de entrega"**: a **cópia guardada no pedido** (rua, número, bairro, cidade/UF, CEP; apelido se houver). **Pedido de retirada** ([[checkout]], #450): o cartão mostra **só "Retirada"**, sem endereço.
- **"Forma de pagamento"** (cartão ao lado do endereço): mostra só a forma escolhida no checkout ("Cartão de crédito", "Pix" ou "Boleto"), **nunca** "final 1234", número, nome ou validade do cartão. Se o pedido não guardar a forma, o cartão some e o endereço ocupa a largura toda. **Para o Back:** a forma escolhida é um dado do pedido (só o nome do método, sem dado de cartão); conferir se já existe.
- **Botões** lado a lado: **"Voltar aos pedidos"** (contorno, leva a `/conta/pedidos`) e **"Confirmar pagamento"** (primário verde, com ícone de cartão), **este só com o pedido "Aguardando pagamento"**. "Confirmar pagamento" chama a **operação de confirmar pagamento que já existe**, **simulado: nenhum valor é cobrado** e nenhum dado de cartão existe ([[pagamento]], [[ADR-020-aviso-de-portfolio-no-pagamento]]); o pedido vira "Pago", o e-mail usa o adaptador de desenvolvimento ([[email-pedido]]), e a tela se atualiza. A rota do cliente, com posse (alheio = 404), só "Aguardando pagamento" (outro status = 409), dentro da validade (vencido não paga), idempotência e sem dado de cartão, está definida em [[pagamento]] e nos cenários acima; **o Back a implementa** (a rota existe só para o cliente dono; a do admin segue como está).
- **Nota de rodapé do design** ("Caso tenha algum problema, entre em contato conosco."): **texto de exemplo, não entra** (não há canal de contato definido).
- **Sem previsão de entrega, sem cupom e sem rastreio**; o bloco "Tá chegando!" de 27/11 sai (o design de 1/12 não o traz).
- **Sem tempo real:** a tela lê o pedido ao abrir e tem o botão "Atualizar" (link discreto abaixo do cartão); sem WebSocket nem som ([[ADR-002-hospedagem-api]]).
- **Posse:** a rota usa a leitura de um pedido do cliente da sessão ([[pedidos-cliente]]); pedido de outro cliente ou inexistente responde 404 e a tela mostra a página "não encontrada" ([[erros-e-vazios]]). Nada de outro cliente aparece na resposta nem no log.
- **Carregando e erro:** skeleton do cartão e das etapas; erro: "Não foi possível carregar este pedido." e "Tentar de novo".

## Fora de escopo

- Previsão de entrega, transportadora, rastreio, "Comprar novamente", cupom, chat e WhatsApp.
- Status em tempo real (LB-69, Pós-MVP).
- Cancelar o pedido pelo cliente.

## Referência visual

- **`detalhe_pedido_correto.png` (1/12) vale; a tela 09 abaixo é histórica.** **Tela 09:** título em Kaushan Script, cartão do pedido com o selo, linha do tempo com 4 etapas, endereço e resumo. Sem "Previsão de entrega", sem a linha de cupom e sem "Mix & Match" e "Carrinho" na barra inferior (a barra da loja de [[catalogo]]). Normalizada ao padrão aprovado ([[identidade-visual]]).

## Seams de teste

> [!info] Proposta do Spec, vetável

- **Leitura do pedido com o histórico** (API, unitário e integração com banco real): a resposta traz, por pedido, a lista de mudanças de status com data; o pedido de outro cliente responde 404 e o log não traz dado pessoal.
- **Etapas** (componente): concluídas, atual e por vir, o caso "Cancelado", "Confirmar pagamento" só com "Aguardando pagamento" e nenhum dado de cartão na tela.
- **E2E** (celular, 360 × 640): um pedido "Em preparo" criado pela API de teste aparece com as etapas certas; tocar nele em "Meus pedidos" abre esta tela; o "Aguardando pagamento" abre o pagamento.

## Fatias, com dono e ordem

| # | Card | Dono | O que entrega |
| --- | --- | --- | --- |
| 1 | LB-67 (#108) | Back | A leitura de um pedido de [[pedidos-cliente]] (fatia 2 dela) devolve também o histórico de status com data, sem o motivo |
| 2 | LB-67 (#108) | Front | `/conta/pedidos/[id]` com as 5 etapas, os itens, o endereço, a forma de pagamento e o "Confirmar pagamento", e o toque em "Meus pedidos" e em "Pedidos recentes" que leva a ela |

A fatia 1 vem depois da fatia 2 de [[pedidos-cliente]] (a leitura do pedido).

Candidatos a ADR: nenhum.

## Decisões relacionadas

- [[pedidos-cliente]], [[pagamento]], [[admin]], [[erros-e-vazios]], [[identidade-visual]]

## Decisões tomadas sem consulta

Recomendações do Spec em 27/11, por ordem do Diego de completar todas as telas; qualquer uma pode ser vetada.

- **Sem previsão de entrega, sem cupom e sem rastreio**, como em [[pedidos-cliente]].
- **Textos das etapas** do design, com "transportadora" e "chegará em breve" trocados.
- **Motivo do cancelamento nunca aparece ao cliente.**
- **O "Aguardando pagamento" agora abre este detalhe** (1/12), com o botão "Confirmar pagamento" simulado.
