---
status: pronto
modulo: pagamento
card-notion: https://app.notion.com/p/3fd490a7ac7d81dd8e55ee63c71ba30d
prioridade: P0
criado: 2026-11-13
atualizado: 2026-12-15
issues:
  - "#33 LB-57"
  - "#34 LB-58"
  - "#35 LB-59"
  - "#36 LB-60"
tags:
  - feature
---

# Pagamento só visual com Pix e cartão

> [!info] Origem
> Item 6 da [[sequencia-telas]], **feito por último**, depois de todo o resto do projeto. Derivada dos cards do Notion **LB-57** (#33, Pix com QR e validade de 30 minutos), **LB-58** (#34, cartão em até 12x), **LB-59** (#35, webhooks, que sai) e **LB-60** (#36, cancelar pedidos expirados, já mergeado), e das telas 17 (Pagamento com cartão), 18 (Pagamento Pix) e 30 (Pix aguardando e expirado). Segue o [[checkout]] e o [[ADR-018-pagamento-simulado]], que substitui o [[ADR-004-mercado-pago]]. A confirmação e "Meus pedidos" estão em [[pedidos-cliente]]; a ação do admin, em [[admin]]. Os termos seguem o [[GLOSSARY]].

> [!important] Pagamento só visual (Diego, 15/11)
> O Leguelé Beer é projeto de portfólio: **nenhum pagamento é real e tudo que envolve pagamento é só visual**. Não há gateway (nem real, nem simulado com lógica), cobrança, webhook, conta, chave, CPF nem dado de cartão, e nenhum valor é cobrado. Reescrita em 15/11 a partir da versão de 13/11 (Mercado Pago em modo de testes). Em 16/11, [[ADR-020-aviso-de-portfolio-no-pagamento]] (substitui o [[ADR-018-pagamento-simulado]]): toda tela de pagamento leva o aviso de projeto sem fins lucrativos e o botão "Voltar".

## História de usuário

- **Como** visitante do portfólio com o pedido confirmado
- **Quero** que "Finalizar pedido" crie o pedido e me leve direto à tela "Pagamento confirmado", com o resultado do meu pedido (opção A, decisão do Diego, ordem do Diego ao Orchestrator na virada de 14 para 15/12/2026: "siga com o recomendado"; as telas de Pix e cartão de teste, com a contagem da validade, só voltam se o Diego pedir)
- **Para** ver a compra completa sem gastar dinheiro

> [!warning] Revisão da Fase 2 pendente (29/11)
> O checkout agora é **uma página só** ([[checkout]]): onde esta spec ainda fala em "etapa Pagamento", "etapa Entrega", "Revisão" ou "Continuar para revisão" (cenários de cartão e de "Voltar", tela 17), vale a página única "Finalizar pedido" e a **seção "Pagamento (apenas visual)"** com Cartão, Pix e Boleto. As **telas de pagamento** (campos do cartão, aviso, "Voltar", "Confirmar pedido") têm design aprovado (`pagamento_correto.png`) e **serão reespecificadas na Fase 2**, quando o Diego liberar. Regra que já vale: **nenhum dado de cartão sai do navegador nem é guardado, e não se mostra "final" de cartão.**

> [!important] Opção A (decisão do Diego: ordem do Diego ao Orchestrator na virada de 14 para 15/12/2026: "siga com o recomendado"; a recomendada era a A): "Finalizar pedido" vai direto a "Pagamento confirmado"
> Registrada no [[ADR-024-fluxo-direto-a-pagamento-confirmado]], que substitui o que o [[ADR-018-pagamento-simulado]] e o [[ADR-020-aviso-de-portfolio-no-pagamento]] diziam sobre as telas de pagamento (Pix, cartão e "Voltar"). O aviso de projeto sem fins lucrativos do 020 continua valendo.
>
> O pagamento continua só visual ([[ADR-020-aviso-de-portfolio-no-pagamento]], que mantém o [[ADR-018-pagamento-simulado]]): sem gateway, cobrança, webhook nem dado de cartão. "Finalizar pedido" ([[checkout]]) cria o pedido e, criado, o confirma na hora pela rota do cliente **`POST /me/pedidos/:id/confirmar-pagamento`** (já na API e no site, #476 e #478); o site abre `/pedido/<id>/confirmado`. **Não existem as telas de Pix (QR e contagem), de cartão (campos de teste e parcelas), de boleto nem "Pagamento em análise" e "Pix expirado"**: as seções "Pix", "Cartão de teste" e "Fluxo das telas" abaixo ficam só como histórico e voltam a valer se o Diego pedir essas telas. Cartão, Pix e Boleto são só o rótulo da escolha em "Pagamento (apenas visual)". Falha na confirmação: o pedido fica "Aguardando pagamento", e o site manda para "Meus pedidos".

> [!important] Fase 2 liberada só para "Pagamento confirmado" e o Resumo (Diego, 1/12)
> Fluxo: **adicionar produto → Geladeira → Resumo → Finalizar compra → pagar** ([[geladeira]], [[checkout]]). Em "Finalizar pedido", o botão verde de confirmar leva a uma **tela simples "Pagamento confirmado"**, **sem nenhum dado de cartão** (nem "final 1234") e com o aviso de projeto de portfólio ([[ADR-020-aviso-de-portfolio-no-pagamento]]). Esta é a **única** tela de pagamento liberada: as telas de cartão com "Voltar" e as demais da Fase 2 (Meus pedidos, Detalhe do pedido) **continuam sem reespecificação**, esperando o Diego. Onde esta spec descreve o fim do fluxo (Pix, "Já paguei", cartão de teste), vale o que está acima até a Fase 2 ser liberada. Regra de [[pedidos-cliente]], seção "Pagamento confirmado".
>
> **Estado do pedido (decisão vetável do Orchestrator, 1/12):** ao confirmar o pagamento simulado, o pedido vira **"Pago"**, pela mesma lógica de "Confirmar pagamento" do admin; o e-mail do pedido usa o adaptador de desenvolvimento ([[email-pedido]]). **Isto substitui** o cenário "O admin confirma o pagamento", a recomendação "ação do admin" e a decisão "Pago pela ação do admin" abaixo (marcados como substituídos).
>
> **Rota do cliente para confirmar o pagamento simulado** (nome sugerido `POST /pedidos/{id}/confirmar-pagamento`; o Back ajusta o caminho). Regras, todas com teste:
>
> - **Posse:** só o cliente dono do pedido; pedido alheio ou inexistente responde **404**, sem dado do pedido.
> - **Só "Aguardando pagamento" paga:** pedido **já "Pago"** responde **200** idempotente (sem novo efeito; ver "Idempotente"); **Em preparo, Saiu para entrega, Entregue e Cancelado** respondem **409** e não mudam nada.
> - **Dentro da validade:** pedido vencido não paga: a API o expira (mesmo caso de uso do LB-60), responde **409** e o pedido fica "Cancelado".
> - **Idempotente:** repetir a chamada (duplo toque, reenvio) **não tem efeito duplicado**: uma só baixa de estoque, uma só baixa da Geladeira e um só histórico; a repetição (pedido já "Pago") responde **200** com o pedido e sem novo efeito.
> - **Só simulado:** o corpo da chamada não leva dado de cartão, valor nem forma de pagamento; nenhum valor é cobrado. Na mesma transação: o pedido fica "Pago", a reserva vira baixa no estoque físico, sai a baixa pendente da Geladeira ([[pedidos-cliente]]) e o status anterior vai ao histórico, com quem e quando.
> - A ação do admin ([[admin]]) continua existindo e usa a mesma lógica.
## Cenários

```gherkin
# language: pt
Funcionalidade: Pagamento só visual com Pix e cartão

  Esquema do Cenário: Finalizar pedido vai direto a Pagamento confirmado (opção A, 14/12)
    Dado que escolhi <forma> em "Pagamento (apenas visual)" e toquei em "Finalizar pedido"
    Quando o pedido é criado e o pagamento simulado o confirma
    Então o pedido fica "Pago" e sou levado a "Pagamento confirmado", sem tela de QR, de cartão, de boleto nem contagem de validade
    E vejo o número do pedido, os totais e o aviso de projeto de portfólio, sem nenhum dado de cartão

    Exemplos:
      | forma  |
      | Cartão |
      | Pix    |
      | Boleto |

  Cenário: A confirmação simulada não conclui
    Dado que o pedido foi criado e a confirmação do pagamento simulado falhou
    Quando a página recebe a resposta
    Então vejo "Seu pedido foi criado, mas o pagamento não confirmou. Veja em Meus pedidos."
    E o pedido segue "Aguardando pagamento" até expirar ou ser confirmado

  Cenário: [Sem tela desde 14/12, opção A] Tela do Pix
    Dado que finalizei em "Finalizar pedido" um pedido de R$ 162,00 com Pix
    Quando a tela de pagamento do pedido abre
    Então vejo a imagem decorativa do QR, o código de demonstração com "Copiar código" e "Expira em 30:00" contando para trás
    E nada é cobrado e o pedido continua "Aguardando pagamento"

  Cenário: [Sem tela desde 14/12, opção A] Pix expirado
    Dado um pedido de Pix "Aguardando pagamento"
    Quando a contagem chega a zero ou abro a tela de pagamento depois da validade
    Então vejo "Pix expirado" e o botão "Refazer pedido"
    E o pedido está "Cancelado", as unidades reservadas voltaram a ficar disponíveis e a Geladeira não mudou

  Esquema do Cenário: [Sem tela desde 14/12, opção A] Parcelas do cartão
    Dado um pedido de R$ 154,30
    Quando escolho <parcelas> no cartão
    Então vejo <resultado> antes de confirmar

    Exemplos:
      | parcelas | resultado                           |
      | 1x       | "1x de R$ 154,30 sem juros"         |
      | 2x       | "2x de R$ 77,15 sem juros"          |
      | 3x       | "3x de R$ 54,54 (total R$ 163,62)"  |
      | 12x      | "12x de R$ 15,49 (total R$ 185,88)" |

  Esquema do Cenário: [Sem tela desde 14/12, opção A] Cartão de teste
    Dado que estou na etapa Pagamento com cartão
    Quando digito o número "<numero>" e sigo até "Confirmar pedido"
    Então <resultado>

    Exemplos:
      | numero              | resultado                                                                                                                       |
      | 4111 1111 1111 1111 | o pedido é criado "Aguardando pagamento", só com a forma "cartão" e as parcelas, e vejo "Pagamento em análise" na tela do pedido |
      | 5555 4444 3333 1111 | vejo "Use um dos cartões de teste." no campo do número e não passo da etapa Pagamento                                          |

  Cenário: [Substituído em 1/12 pela rota do cliente] O admin confirma o pagamento (recomendação vetável)
    Dado um pedido "Aguardando pagamento" dentro da validade, com a tela de pagamento aberta no celular do cliente
    Quando o admin toca em "Confirmar pagamento" no detalhe do pedido
    Então o pedido fica "Pago", a reserva vira baixa no estoque físico e sai a baixa da Geladeira
    E em até 5 segundos a tela do cliente leva a "/pedido/<id>/confirmado"

  Cenário: Aviso e atalhos em "Pagamento confirmado"
    Dado que estou em "Pagamento confirmado"
    Então vejo o aviso "Este é um projeto sem fins lucrativos, feito para portfólio. Nenhum pagamento é real e nada é cobrado."
    E vejo "Meus pedidos" e "Voltar ao catálogo"
```

> A posse da tela de pagamento (pedido de outro cliente ou inexistente dá "não encontrada", sem dados do pedido) segue nas regras abaixo e na matriz de posse de [[qualidade-compra]].

## Regras de negócio

### Só visual

- **Nenhuma lógica de pagamento:** sem gateway (nem real, nem simulado), sem cobrança, sem webhook nem aviso de pagamento, sem aprovação automática ou tardia, sem idempotência por pagamento ([[ADR-018-pagamento-simulado]]). Não há gateway nem cobrança: a única rota de pagamento é a simulada do cliente, `POST /me/pedidos/:id/confirmar-pagamento`, que só muda o status do pedido (sem corpo de pagamento; ver a opção A no topo e "De Aguardando pagamento a Pago").
- **O pedido continua o mesmo:** criado "Aguardando pagamento" com reserva e validade de 30 minutos ([[checkout]]), expiração no uso e pelo cron (LB-60, já mergeado), status e estoque como em [[pedidos-cliente]] e [[admin]].
- **Aviso de projeto sem fins lucrativos e botão "Voltar" (Diego, 16/11, [[ADR-020-aviso-de-portfolio-no-pagamento]]):** substitui a decisão de 30/10 só para as telas de pagamento. Em **toda** tela de pagamento (a etapa Pagamento do checkout com Pix ou cartão, a tela do Pix, "Pagamento em análise", "Pix expirado" e "Pedido cancelado"):
  - **Aviso**, em destaque no alto, abaixo do cabeçalho, sempre visível sem rolar e sem botão de fechar: "Este é um projeto sem fins lucrativos, feito para portfólio. Nenhum pagamento é real e nada é cobrado." (texto novo, recomendação vetável do item 2).
  - **Botão "Voltar"** (secundário, ao lado dos botões da tela, também no celular): na etapa Pagamento leva à etapa Entrega; nas telas do pedido leva a "Meus pedidos", onde o pedido "Aguardando pagamento" segue tocável. Não cancela nem altera o pedido; quem quiser desistir cancela ou deixa expirar.
  - O resto do site continua sem aviso de portfólio ([[termos-privacidade]]).
- Nenhum dado pessoal ou de cartão vai à API ou a terceiros por causa do pagamento. A Política de Privacidade não muda por esta spec.

### De "Aguardando pagamento" a "Pago"

> [!question] [Substituída em 1/12 pela rota do cliente, ver o topo] Recomendação do Spec, vetável
> Sem lógica de pagamento, o pedido passa a "Pago" por uma **ação do admin**: "Confirmar pagamento" no detalhe do pedido ([[admin]]). Alternativas: (B) o pedido nunca fica "Pago" e só expira ou é cancelado; (C) um botão do próprio cliente, que seria lógica de pagamento e o Diego excluiu.

- **"Confirmar pagamento"** aparece só para pedido "Aguardando pagamento" dentro da validade. Na mesma transação e com a conferência de status do [[admin]] ("Concorrência"): o pedido fica "Pago", a reserva é consumida e vira baixa no estoque físico (o movimento "Venda" no histórico do estoque só existe depois da tabela de movimentos do LB-75, fatia 5 de [[admin]]; antes dela, a reserva consumida basta e o histórico não é exigido), sai a baixa pendente da Geladeira ([[pedidos-cliente]]) e o status anterior vai ao histórico do pedido, com quem e quando.
- **Vencido:** se a validade já passou, a API expira o pedido (mesmo caso de uso do LB-60) e responde 409; o admin vê o pedido "Cancelado".
- **Uma vez só:** a segunda tentativa, ou a corrida com a expiração ou o cancelamento, responde 409 e não muda nada (regra de concorrência do [[admin]]).
- Entra com o LB-76 (#76), item 8, antes das telas de pagamento: o resto do projeto não depende delas.

### Fluxo das telas [histórico: vale a opção A no topo]

- **Escolha na seção "Pagamento (apenas visual)"** da página Finalizar pedido ([[checkout]]): Cartão (Débito ou Crédito), Pix ou Boleto, tudo só visual; o cartão vem pré-selecionado e as **parcelas existem só no crédito**. O boleto abre uma tela visual própria, sem código válido, com o mesmo aviso e "Voltar".
- **Pix:** a seção "Pagamento (apenas visual)" da página Finalizar pedido só registra a escolha. Depois de "Finalizar pedido", o site abre a tela de pagamento do pedido. O QR nunca aparece antes de confirmar ([[sequencia-telas]], divergência 18 e 30).
- **Cartão:** os campos do cartão de teste ficam na **tela de pagamento do cartão** (não mais numa etapa do checkout) e são conferidos só no site. A criação do pedido recebe só a forma "cartão" e as parcelas; depois, o site abre a tela de pagamento do pedido em "Pagamento em análise".
- **Tela de pagamento do pedido** `/pedido/[id]/pagamento`: exige conta; posse antes de qualquer desvio (pedido de outro cliente ou inexistente dá "não encontrada", como em [[pedidos-cliente]]). Pedido "Pago" ou depois leva à confirmação; "Cancelado" mostra "Pix expirado" (expirado) ou "Pedido cancelado" (pelo admin), com "Refazer pedido". Sem troca de forma de pagamento.
- **Consulta do status:** sem WebSocket ([[ADR-002-hospedagem-api]]), a tela lê o status do pedido a cada 5 s enquanto está aberta e visível, e no botão "Já paguei" (que só lê de novo). Pago: vai à confirmação. Ler o pedido já aplica a expiração no uso (LB-60).
- **Validade:** 30 minutos desde a criação; vencido a partir de 30:00 ([[checkout]]). A contagem usa o horário de vencimento dado pela API, não o relógio do aparelho.
- **Retomar** (pergunta 3 de 13/11): em "Meus pedidos", o pedido "Aguardando pagamento" fica tocável e leva a esta tela, quando ela existir ([[pedidos-cliente]]).

### Pix (LB-57, telas 18 e 30) [sem tela desde 14/12, opção A]

- **Tela:** imagem decorativa do QR, código de demonstração com "Copiar código", contagem "Expira em mm:ss", "Aguardando pagamento", os passos "Como pagar", o resumo (quantidade de itens, subtotal, frete e total) e "Já paguei".
- **QR inválido:** a imagem é uma ilustração fixa do site, igual para todos os pedidos, que não é um QR legível e não paga nada. O código de demonstração também é um texto fixo do site, fora do formato do Pix, que nenhum app de banco aceita.
- **Copiar código:** leva o texto à área de transferência e mostra o toast "Código copiado". Se o navegador recusar, o texto fica selecionado para copiar à mão.
- **Expirado** (pergunta 2 de 13/11): ao zerar a contagem (ou ao abrir depois), a tela relê o pedido e mostra "Pix expirado", "O tempo para pagamento se esgotou." e "Refazer pedido", que leva ao checkout com a Geladeira como estava (novo pedido, nova reserva).

### Cartão de teste (LB-58, tela 17) [sem tela desde 14/12, opção A]

- **Campos:** número, nome, validade e CVV, só na tela. Abaixo do número, a ajuda "Cartões de teste: 4111 1111 1111 1111 ou 4000 0000 0000 0002."
- **Só cartões de teste:** o site aceita só esses dois números; qualquer outro mostra "Use um dos cartões de teste." e não deixa seguir. Validade no futuro e CVV de 3 dígitos, conferidos no site. Assim ninguém digita um cartão real.
- **Nada do cartão sai do aparelho:** número, nome, validade e CVV nunca vão à API, nunca ficam em armazenamento local, URL ou log, e só ficam na memória da página. Voltar etapas ou recarregar pede o cartão de novo.
- **Parcelas** (pergunta 1 de 13/11, opção B, sem gateway): de 1x a 12x para qualquer total. 1x e 2x sem juros; de 3x a 12x com a taxa fixa de 2,99% a.m., tabela Price: parcela = total × 0,0299 / (1 − 1,0299^−n), arredondada ao centavo (meio centavo para cima), e total com juros = parcela × n. Cálculo puro no `@leguele/shared`, em centavos, só para mostrar. O total do pedido na loja não muda.
- **Depois de confirmar:** a tela de pagamento do pedido mostra "Pagamento em análise", "A loja confirma o pagamento em instantes.", a contagem da validade e o resumo com as parcelas. Os dois cartões de teste dão o mesmo resultado (não há recusa).
- Salvar cartão fica fora.

## Ajustes no código já mergeado

Para o Back, no item 6 ou antes, se atrapalhar: a porta `PaymentGateway` da expiração (a expiração passa a só cancelar), as tabelas de cobrança e de avisos do gateway no schema deixam de ter uso. No corpo de criar pedido, o `cartaoSchema` do `@leguele/shared` perde `token` e `bandeira`: a API recebe só `{ tipo: "pix" }` ou `{ tipo: "cartao", parcelas }` (1 a 12), e o pedido guarda só a forma e as parcelas; a bandeira, se o site quiser mostrá-la, fica só no site. Os schemas de parcelas do `@leguele/shared` passam a usar o cálculo da loja.

## Fora de escopo

- Telas de Pix, cartão e boleto, "Pagamento em análise" e "Pix expirado" (opção A, 14/12).
- Gateway real ou simulado, cobrança, webhook, aprovação automática, troca de forma de pagamento, recusa, conta, chaves, spike LB-54, CPF e formulário seguro de terceiros ([[ADR-018-pagamento-simulado]]).
- Código de boleto real, Pix automático, salvar cartão, assinaturas do Clube.
- Reembolso, estorno e chargeback (não há dinheiro).
- Atualização em tempo real por WebSocket e e-mails de pagamento (LB-81 em aberto, [[pedidos-cliente]]).

## Referência visual

- **Tela 17:** o passo Pagamento do checkout com os campos do cartão, a ajuda dos cartões de teste e as parcelas; parcelas e "sem juros" conforme esta spec (não 3x sem juros do design); "Continuar para revisão".
- **Tela 18:** a tela de pagamento do pedido, depois de confirmar, sem o indicador de etapas; QR decorativo, contagem, código com "Copiar código", "Como pagar", resumo e "Já paguei".
- **Tela 30:** "Aguardando pagamento" e "Pix expirado" são estados da mesma tela; "Gerar novo Pix" vira "Refazer pedido"; sem "Voltar para o pedido" (o detalhe do pedido é MVP+).
- Normalizado ao padrão aprovado (regra da revisão em [[sequencia-telas]]).

## Seams de teste

> [!info] Proposta do Spec, vetável

- **Parcelas** (`@leguele/shared`, unitário): 1x e 2x sem juros, 3x e 12x pela Price de 2,99% com o arredondamento da spec (R$ 154,30: 3x de R$ 54,54, total R$ 163,62; 12x de R$ 15,49, total R$ 185,88).
- **Cartão de teste** (site, componente): só os dois números passam; número, nome, validade e CVV fora do armazenamento local, da URL e do corpo enviado à API.
- **Confirmar pagamento** (API, já na `main` desde o #337): caso de uso com repositório em memória e relógio fake (na validade fica "Pago" com baixa; vencido expira e 409; repetido 409); integração com banco real (confirmar × expirar × cancelar ao mesmo tempo deixa um só resultado: se confirmar vencer, uma baixa de estoque físico e uma da Geladeira; se expirar ou cancelar vencer, nenhuma baixa de estoque físico nem da Geladeira e a reserva liberada uma vez).
- **Telas** (componente, relógio controlado): contagem a partir do vencimento da API, "Código copiado", leitura a cada 5 s e no "Já paguei", estado expirado, "Pagamento em análise", posse.
- **Aviso e "Voltar"** (componente e E2E): o aviso e o botão aparecem em cada uma das telas da tabela do cenário, e o destino do "Voltar" confere; teste visto falhando ao tirar o aviso de uma tela. No E2E (celular, 360 × 640), o aviso aparece sem rolar na etapa Pagamento, no Pix e em "Pix expirado".
- **E2E** (celular, 360 × 640): Pix até a tela de pagamento e, com o admin confirmando, a confirmação; Pix expirado pelo relógio da API de teste ([[qualidade-compra]]); cartão de teste até "Pagamento em análise".

## Fatias, com dono e ordem

| # | Card | Dono | O que entrega |
| --- | --- | --- | --- |
| 1 | LB-76 (#76) | Back e Front | "Confirmar pagamento" do admin, dentro da fatia do LB-76 do [[admin]] (antes das telas) |
| 2 | LB-57 (#33) | Front | `/pedido/[id]/pagamento` com QR decorativo, código, contagem, leitura do status e expirado |
| 3 | LB-58 (#34) | Front | Campos do cartão de teste, parcelas e "Pagamento em análise" |

As fatias 2 e 3 (telas de Pix e de cartão) **saem do MVP pela opção A** (14/12): o checkout já leva a "Pagamento confirmado" ([[checkout]]). Só voltam se o Diego pedir. O LB-60 (#36) já está mergeado; o LB-59 (#35) e o spike LB-54 (#30) saem ([[ADR-018-pagamento-simulado]]).

Candidatos a ADR: nenhum além do [[ADR-020-aviso-de-portfolio-no-pagamento]], escrito junto com esta mudança (substitui o [[ADR-018-pagamento-simulado]]).

## Decisões relacionadas

- [[checkout]], [[pedidos-cliente]], [[admin]], [[geladeira]], [[termos-privacidade]], [[qualidade-compra]]
- [[mvp-corte]], [[sequencia-telas]], [[ADR-002-hospedagem-api]], [[ADR-018-pagamento-simulado]], [[ADR-009-guard-global-fechado]]

## Decisões do Diego

### 14/12 (decidida)

- **Opção A: "Finalizar pedido" vai direto a "Pagamento confirmado"**, sem telas de Pix, cartão, boleto, "Pagamento em análise" nem "Pix expirado"; o pagamento segue só visual. Recomendada pelo Orchestrator; o Diego a confirmou (ordem do Diego ao Orchestrator na virada de 14 para 15/12/2026: "siga com o recomendado"). **Substitui o que o [[ADR-018-pagamento-simulado]] e o [[ADR-020-aviso-de-portfolio-no-pagamento]] diziam sobre as telas de pagamento**, no [[ADR-024-fluxo-direto-a-pagamento-confirmado]].

### 16/11

- **Aviso e botão "Voltar" nas telas de pagamento:** toda tela de pagamento (Pix, cartão, aguardando, expirado) leva o aviso de que este é um projeto sem fins lucrativos (portfólio) e um botão para voltar. Substitui a decisão de 30/10 de não ter aviso, só nessas telas. Ver [[ADR-020-aviso-de-portfolio-no-pagamento]], que substitui o [[ADR-018-pagamento-simulado]].
- **Textos e destinos (recomendada, vetável):** o texto do aviso e os destinos do "Voltar" acima são do Spec.

### 15/11

- **Pagamento não é real e é só visual:** sem Mercado Pago, conta, chave, gateway (real ou simulado), cobrança, webhook, CPF ou cartão reais; QR inválido; cartão de teste só na tela; sem aviso de portfólio (**mudado em 16/11**: as telas de pagamento passam a ter o aviso, ver acima); as telas de pagamento são feitas por último. Ver [[ADR-018-pagamento-simulado]].

### 13/11

Perguntas levadas pelo Orchestrator. Resposta do Diego: "todas as recomendadas". Com a decisão de 15/11, mudaram as respostas 1, 4, 5 e 6.

1. **Juros do cartão: A**, com a B se não desse para configurar o gateway. **Desde 15/11 vale a B:** taxa fixa de 2,99% a.m. (tabela Price), só para mostrar.
2. **Pix expirado: A.** "Refazer pedido" volta ao checkout com a Geladeira intacta e gera um novo pedido.
3. **Retomar o pagamento: A.** O pedido "Aguardando pagamento" fica tocável em "Meus pedidos" e leva à tela do pagamento.
4. **CPF no pagamento: A.** **Sem efeito desde 15/11:** não há CPF.
5. **Aprovação depois da expiração: A.** **Sem efeito desde 15/11:** não há aprovação; o admin não confirma pedido vencido.
6. **Conta de teste no Mercado Pago: A.** **Sem efeito desde 15/11:** não há conta nem chave.

## Decisões tomadas sem consulta

Recomendações aplicadas pelo Spec (13/11, revistas em 15/11); qualquer uma pode ser vetada.

- **[Substituída em 1/12: o cliente confirma pela rota simulada]** **"Pago" pela ação "Confirmar pagamento" do admin**, só na validade (ver a recomendação acima). Muda o "Pago só pelo pagamento, nunca pelo admin" do [[admin]].
- **Cartões de teste fixos** e qualquer outro número recusado no site, para ninguém digitar um cartão real; os dois dão o mesmo resultado.
- **QR e código fixos do site**, iguais para todos os pedidos e ilegíveis como Pix.
- **Parcelas de 1x a 12x para qualquer total**, com arredondamento da parcela ao centavo e total = parcela × n.
- **"Já paguei" só relê o status**; sem troca de forma de pagamento.
- **Até as telas de pagamento existirem, o checkout leva a "Meus pedidos"** ([[checkout]]).
- **Textos novos:** "Copiar código", "Código copiado", "Já paguei", "Pix expirado", "O tempo para pagamento se esgotou.", "Refazer pedido", "Pedido cancelado", "Pagamento em análise", "A loja confirma o pagamento em instantes.", "Use um dos cartões de teste.", "Cartões de teste: 4111 1111 1111 1111 ou 4000 0000 0000 0002.", "Confirmar pagamento", "Voltar" e o aviso "Este é um projeto sem fins lucrativos, feito para portfólio. Nenhum pagamento é real e nada é cobrado."

## Tickets propostos

Reconciliação das issues #30, #33, #34, #35, #36 e #76, a pedir ao Orchestrator depois do merge desta spec (aprovação permanente para reconciliar issue com spec mergeada), listada na descrição do PR. Nenhuma issue nova.
