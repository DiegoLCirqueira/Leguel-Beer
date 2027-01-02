---
status: pronto
modulo: checkout
card-notion: https://app.notion.com/p/3fd490a7ac7d8128a0c5c62279998c00
prioridade: P0
criado: 2026-10-28
atualizado: 2026-12-15
issues:
  - "#31 LB-55"
  - "#32 LB-56"
  - "#27 LB-38"
tags:
  - feature
---

# Checkout

> [!info] Origem
> Item 5 da [[sequencia-telas]]. Derivada dos cards do Notion **LB-55** (#31, checkout no celular; desde 28/11 numa página só), **LB-56** (#32, criar o pedido com reserva atômica de estoque) e **LB-38** (#27, esgotada pelas reservas), e da tela 29 (Endereço fora da área); as telas 05 a 07 foram substituídas pela página única do design do Diego de 28/11. Reescrita em 13/11 a partir do rascunho de 28/10. As telas de pagamento (Pix e cartão, só visuais, feitas por último, [[ADR-018-pagamento-simulado]]) estão em [[pagamento]]; a confirmação e "Meus pedidos", em [[pedidos-cliente]]; endereços, área e frete, em [[enderecos-entrega]]; maioridade e login ao finalizar, em [[dados-pessoais]]. Spec fechada pelo Spec em modo autônomo ([[ADR-016-ciclo-continuo-da-banda]]; Diego, 13/11: "sempre vá pelas recomendadas"): o que os cards não definiam virou recomendação aplicada, listada em "Decisões tomadas sem consulta". Os termos seguem o [[GLOSSARY]].

## História de usuário

- **Como** cliente com cervejas na Geladeira
- **Quero** escolher o endereço e a forma de pagamento, revisar tudo e finalizar o pedido numa única página no celular
- **Para** receber as cervejas em casa sem atrito e sem surpresa no valor

## Cenários

```gherkin
# language: pt
Funcionalidade: Checkout

  Esquema do Cenário: Finalizar pedido numa página só
    Dado que entrei na conta com 3 Maré Alta e 2 Cupuaçu Ale na Geladeira e o endereço padrão "Casa" a 5,2 km
    Quando abro "Finalizar pedido", escolho <entrega>, escolho Pix em "Pagamento (apenas visual)" e toco em "Finalizar pedido"
    Então é criado um pedido com subtotal de R$ 149,00, frete de <frete>, total de <total> e <destino>
    E o pagamento simulado o confirma na hora: o pedido fica "Pago" e as 5 unidades saem do estoque físico e da Geladeira
    E sou levado a "Pagamento confirmado" (/pedido/<id>/confirmado), sem tela de Pix, cartão ou boleto

    Exemplos:
      | entrega                        | frete     | total      | destino                         |
      | "Entrega" no endereço "Casa"   | R$ 13,00  | R$ 162,00  | o endereço "Casa" e Pix         |
      | "Retirada"                     | R$ 0,00   | R$ 149,00  | o modo "retirada" e Pix         |

  Cenário: O pagamento simulado não confirma
    Dado que o pedido foi criado, mas a confirmação do pagamento simulado falhou
    Quando a página recebe a resposta
    Então vejo "Seu pedido foi criado, mas o pagamento não confirmou. Veja em Meus pedidos." com o atalho para "Meus pedidos"
    E o pedido segue "Aguardando pagamento", com a reserva e a validade de 30 minutos

  Cenário: Endereço fora da área de entrega
    Dado que meu endereço padrão está a 26 km de rota da cervejaria
    Quando abro "Finalizar pedido" com esse endereço selecionado
    Então vejo "Ainda não entregamos neste endereço", com "Alterar endereço" e "Voltar ao catálogo"
    E "Finalizar pedido" fica desabilitado enquanto o modo é "Entrega"

  Cenário: Retirada não depende de endereço, área nem mapas
    Dado que meu endereço padrão está fora da área ou os mapas estão fora do ar
    Quando escolho "Retirada" em "Entrega ou retirada"
    Então "Finalizar pedido" fica habilitado e o frete é R$ 0,00
    E o pedido é criado com o modo "retirada", sem endereço, mesmo que o corpo traga um frete ou um "enderecoId"
    E se o total do corpo for diferente do calculado, a API responde 409 "TOTAL_CHANGED" e nada é criado

  Esquema do Cenário: Entrar no checkout
    Dado <situacao>
    Quando abro "/checkout"
    Então <resultado>

    Exemplos:
      | situacao                                            | resultado                                                                         |
      | que entrei na conta com a Geladeira vazia           | sou levado à Geladeira                                                            |
      | que estou sem sessão, com 2 Maré Alta na Geladeira  | sou levado a "/entrar" e, depois de entrar, volto ao checkout com as 2 Maré Alta  |
      | que a revalidação tira a única cerveja da Geladeira | sou levado à Geladeira com o aviso da revalidação                                 |
      | que tenho um pedido aguardando pagamento, na validade | sou levado a "Meus pedidos", onde ele segue tocável |

  Cenário: Disputa pela última unidade
    Dado que a "Graviola Witbier" tem 1 unidade disponível
    Quando os clientes A e B confirmam pedidos com ela ao mesmo tempo
    Então só um pedido é criado e a unidade fica reservada para ele
    E o outro cliente vê na página o aviso "Graviola Witbier não está mais disponível" e nenhum pedido criado

  Cenário: Toque duplo em "Finalizar pedido"
    Dado que estou em "Finalizar pedido"
    Quando "Finalizar pedido" chega duas vezes à API com a mesma chave de idempotência
    Então só um pedido é criado e só uma reserva é feita
    E a segunda resposta repete a primeira

  Cenário: O total mudou antes de confirmar
    Dado que revisei um pedido com 3 Maré Alta a R$ 32,00 e 1 Cupuaçu Ale a R$ 26,50, frete de R$ 13,00 e total de R$ 135,50
    E o preço da Maré Alta mudou para R$ 34,00 depois que abri a página
    Quando toco em "Finalizar pedido"
    Então nenhum pedido é criado
    E a página mostra o novo total de R$ 141,50 com o aviso "O preço de Maré Alta mudou"
    E posso tocar em "Finalizar pedido" de novo com o total novo
```

## Regras de negócio

> [!info] Design exato do Diego (28/11): "Finalizar pedido" é UMA página; prevalece sobre as specs antigas e sobre o GPT
> Origem: `Imagens/design correto/finalizar_pedido_correto.png`. Esta seção substitui as antigas etapas Entrega, Pagamento e Revisão em rotas separadas (`/checkout/entrega|pagamento|revisao`, "Continuar para pagamento", "Continuar para revisão", "Confirmar pedido", telas 05 a 07); as regras de negócio por baixo (conta, maioridade, revalidação, criar o pedido, idempotência, reserva) **não mudam**.
> - **Página:** cabeçalho com o botão de voltar, o logo central e a barra inferior de 3 abas com **"Geladeira" ativa** (não há mais aba "Finalizar pedido": a página se abre pelo Resumo da Geladeira; decisão do Diego, 1/12, [[layout-loja]]). Título "Finalizar Pedido" em script com o texto "Revise seu pedido e escolha a forma de entrega e pagamento.", sobre fundo com barril de madeira.
> - **Indicador "Resumo — Entrega — Pagamento"** (círculos com ícone e linha entre eles): marca as três **seções da mesma página**; o círculo da seção completa fica verde-limão e tocar num círculo leva à seção. Não é navegação entre páginas e substitui "1 Entrega — 2 Pagamento — 3 Revisão".
> - **Seção "Seu pedido"** (cartão com selo "N itens"): cada cerveja com miniatura (garrafa sobre lúpulo), nome, "estilo · volume", preço unitário em verde-limão, o **stepper − N +** e o total da linha; a barra de madeira embaixo mostra "Subtotal (N itens)" e o valor grande em verde-limão. **Conflito:** a Revisão antiga dizia "sem alterar quantidades"; agora o stepper altera a Geladeira ao vivo, com o mesmo limite de quantidade e o aviso "Só temos N unidades" da [[geladeira]]; "−" em 1 unidade remove a cerveja com "Desfazer"; Geladeira vazia mostra o estado vazio com "Voltar à Geladeira". Mudar a quantidade recalcula subtotal, frete e total.
> - **Seção "Entrega ou retirada"**: duas opções de rádio: **"Entrega" ("Receba no seu endereço")**, pré-selecionada, e **"Retirada"** (o design mostra o subtítulo "Retire em nossa fábrica", que **não vale**: ver a regra abaixo). Com Entrega, uma linha mostra o endereço selecionado (o padrão; tocar leva a "Meus endereços" e volta com a escolha, [[enderecos-entrega]]) com a seta; fora da área, sem endereço e mapas fora do ar seguem como estão na "Etapa Entrega". Com Retirada, a linha do endereço some e o **frete é R$ 0,00**. **A Retirada é só um rótulo do design** (decisão do Diego, 29/11: não existe fábrica): a spec **não promete local nem horário de retirada**, não mostra endereço, não tem subtítulo de local (o cartão mostra só "Retirada") e nenhum texto, seed ou e-mail cita fábrica. A linha "Frete" e o "Total" aparecem logo abaixo da barra de madeira (o design não os mostra; recomendação vetável): na entrega, o frete do endereço; na retirada, "Retirada · Grátis".
> - **Seção "Pagamento (apenas visual)"**: três cartões de rádio, com o **aviso curto "Projeto sem fins lucrativos: nada é cobrado."** logo abaixo do título da seção (decisão do Orchestrator, vetável; não cria ADR novo, vale o [[ADR-020-aviso-de-portfolio-no-pagamento]]): **Cartão** ("Débito ou Crédito"), pré-selecionado, **Pix** ("Aprovação na hora") e **Boleto** ("Até 1 dia útil"). O aviso de projeto sem fins lucrativos e o "Voltar" continuam nas telas de pagamento que se abrem depois ([[pagamento]], [[ADR-020-aviso-de-portfolio-no-pagamento]]); nada é cobrado. **Conflito:** a spec dizia "só Pix e cartão de crédito, sem débito e boleto, com Pix pré-selecionado": vale o design (Cartão pré-selecionado, rótulo "Débito ou Crédito" e Boleto, parcelas só no crédito), tudo **só visual**.
> - **Botão "Finalizar pedido ✓ >"** (verde-limão, largura toda) no fim da página, no lugar de "Confirmar pedido"; faz o que o antigo "Confirmar pedido" fazia (maioridade, revalidação, criar o pedido com chave de idempotência, desabilitado com carregamento enquanto a API responde) e, criado, o confirma pelo pagamento simulado e leva a "Pagamento confirmado" ([[pagamento]]; Cartão, Pix e Boleto são só o rótulo da escolha, sem tela própria, ver a opção A abaixo).
> - **Rota:** `/checkout` é a página única; as rotas `/checkout/entrega|pagamento|revisao` deixam de existir (redirecionam para `/checkout`). O estado (entrega ou retirada, endereço, método) fica guardado na aba como antes.
> - **O que muda para o Back:** (1) o corpo de criar o pedido ganha o modo de entrega (`entrega` ou `retirada`), com `enderecoId` só na entrega e frete zero na retirada; o pedido guarda o modo e, na retirada, a marca de "retirada" no lugar do endereço copiado ([[pedidos-cliente]], [[acompanhar-pedido]] mostram só "Retirada"); (2) a forma de pagamento aceita `boleto` além de `pix` e `cartao`, só como rótulo (sem código, sem cobrança, o admin confirma como nos outros, [[pagamento]]); (3) os totais e o `TOTAL_CHANGED` seguem iguais. **Para o Front:** trocar as telas e os E2E das três rotas por esta página.

> [!important] Opção A (decisão do Diego: ordem do Diego ao Orchestrator na virada de 14 para 15/12/2026: "siga com o recomendado"; a recomendada era a A; [[ADR-024-fluxo-direto-a-pagamento-confirmado]]): "Finalizar pedido" vai direto a "Pagamento confirmado"
> O pagamento é só visual ([[ADR-020-aviso-de-portfolio-no-pagamento]], que mantém o [[ADR-018-pagamento-simulado]]). Por isso "Finalizar pedido" faz duas chamadas seguidas: cria o pedido (`POST /me/pedidos`) e, criado, o confirma pela rota simulada do cliente (`POST /me/pedidos/:id/confirmar-pagamento`, [[pagamento]]). O pedido nasce "Aguardando pagamento" e vira "Pago" na hora, e o site abre `/pedido/<id>/confirmado`. **Não há tela de Pix, de cartão nem de boleto**, nem contagem de validade na tela. Só se a confirmação falhar o pedido fica "Aguardando pagamento", e a página mostra "Seu pedido foi criado, mas o pagamento não confirmou. Veja em Meus pedidos." (se o pedido venceu: "Seu pedido expirou e foi cancelado. Faça um novo pedido.").

### Página Finalizar pedido (LB-55)

- **Rota:** `/checkout` é a página única (design do Diego, ver o aviso acima); não há mais etapas em rotas separadas. Com a barra inferior da loja ([[layout-loja]]).
- **Conta:** exigida; sem sessão, vai a `/entrar` e volta ao checkout com a Geladeira ([[dados-pessoais]], LB-31). Não há etapa de identificação.
- **Pedido pendente (reconciliado em 16/12 com o código):** a página do checkout não confere o pendente ao abrir; é ao **tocar em "Finalizar pedido"** que a API devolve `PENDING_ORDER` (409) e o site leva a "Meus pedidos", onde ele segue tocável ([[pedidos-cliente]]); como o pagamento simulado confirma na hora, só fica pendente o pedido cuja confirmação falhou; a criação do pedido confere de novo (`PENDING_ORDER`).
- **Revalidação ao entrar:** ao abrir a página, o site revalida a Geladeira na API ([[geladeira]], LB-52). Os ajustes viram avisos no topo; se a Geladeira ficar vazia (ou já estiver), a página mostra o estado vazio com "Voltar à Geladeira".
- **Estado preservado:** modo de entrega, endereço e método de pagamento ficam guardados na aba e ao recarregar. Dados de cartão não existem nesta página.
- **Entrega** (tela 29 e [[enderecos-entrega]]): mostra o endereço selecionado (o padrão, pré-selecionado); tocar leva a "Meus endereços" e volta com a escolha, só para este pedido (o padrão não muda). A API cota o frete ("Grátis" a partir de R$ 150,00) e diz se está na área. **Fora da área:** "Ainda não entregamos neste endereço", com "Alterar endereço" e "Voltar ao catálogo", e "Finalizar pedido" desabilitado. **Mapas fora do ar:** "Não conseguimos calcular o frete agora. Tente de novo em instantes." e "Finalizar pedido" desabilitado até a cotação dar certo. **Sem endereço salvo:** "Cadastre um endereço para continuar." e o botão "Adicionar endereço". Sem prazo de entrega (LB-65 fora do MVP) e sem "Preferências de entrega".
- **Retirada e frete** (só o servidor decide o frete): `modo` é `entrega` ou `retirada`; **modo ausente = entrega**. O frete é R$ 0,00 **somente** quando o modo é `retirada`; o servidor **nunca** aceita valor de frete do corpo. **Entrega sem `enderecoId` = 422.** **Retirada com `enderecoId` no corpo: o campo é ignorado** (não é guardado nem validado). **Retirada não exige área nem mapas**: não cota frete, não chama o adaptador de mapas e não depende de endereço. Total diferente do que o cliente viu continua `TOTAL_CHANGED` (409). **Pedidos antigos (sem `modo`) valem como entrega.**
- **Pagamento (apenas visual):** três cartões (Cartão "Débito ou Crédito", Pix "Aprovação na hora", Boleto "Até 1 dia útil"); **Cartão vem pré-selecionado**; escolher não cobra nada. **As parcelas existem só no crédito:** na tela visual do cartão há a escolha Débito ou Crédito e as parcelas aparecem só no Crédito ([[pagamento]]). Sem cupom.
- **Maioridade:** sem data de nascimento no perfil, a página mostra "Informe sua data de nascimento para finalizar a compra." com o link para "Dados pessoais" e "Finalizar pedido" desabilitado; a API confere de novo ao criar o pedido ([[dados-pessoais]]).
- **Avisos legais:** "Aprecie com moderação." e o link dos Termos de Uso ([[termos-privacidade]]) perto do botão.
- **"Finalizar pedido"** fica desabilitado e com indicador de carregamento enquanto a API responde.

### Criar o pedido (LB-56)

- **Rota** de criar pedido do cliente, com o cabeçalho `Idempotency-Key`. O corpo traz o **`modo`** (`entrega` ou `retirada`; ausente = entrega), o id do endereço (**`enderecoId`, só na entrega**: obrigatório nela, ignorado na retirada), a forma de pagamento (`{ tipo: "pix" }`, `{ tipo: "boleto" }` ou `{ tipo: "cartao", parcelas }`, com 1 a 12 parcelas e só no crédito; `boleto` é só rótulo, sem código; sem token, sem bandeira e nunca dados do cartão, pois não há gateway, [[ADR-018-pagamento-simulado]]) e o **total que o cliente viu** (sem juros). Itens e preços vêm da Geladeira da conta, revalidada pela API; preço, frete ou itens mandados pelo site são ignorados.
- **Numa transação**, nesta ordem (a reserva de pedido vencido já não conta no disponível, então a criação não expira pedidos: isso fica com a leitura e o cron, [[pagamento]]):
  1. confere a maioridade (422 `UNDERAGE` ou `BIRTH_DATE_REQUIRED`, [[dados-pessoais]]);
  2. já dentro da mesma serialização por cliente do passo 3 (a trava ou a restrição vale desde este passo, para que dois toques com a mesma chave recebam a resposta repetida e não 409 `PENDING_ORDER`), busca a chave de idempotência do cliente: se a mesma chave já criou um pedido com o mesmo corpo, repete a resposta guardada (status e corpo) e para aqui, sem conferir o pendente (o pedido dessa chave não vira `PENDING_ORDER` para ela mesma); com outro corpo, responde 422 `IDEMPOTENCY_KEY_REUSED` ("Idempotência");
  3. confere que o cliente não tem outro pedido "Aguardando pagamento" dentro da validade; se tiver, responde 409 `PENDING_ORDER` com o id dele, e o site leva a "Meus pedidos". Esta conferência e a criação são serializadas por cliente (trava por cliente ou restrição única no banco, a escolha é do Back): duas criações simultâneas do mesmo cliente, mesmo com chaves de idempotência diferentes (duas abas), criam exatamente um pedido; a outra recebe 409 `PENDING_ORDER` com o id desse pedido, sem segunda reserva;
  4. **só na entrega:** confere que o `enderecoId` veio (422 se faltar), é do cliente (404) e está na área (422 `OUT_OF_DELIVERY_AREA`, [[enderecos-entrega]]); **na retirada pula este passo** (sem endereço, sem área, sem mapas);
  5. revalida a Geladeira; vazia, responde 422 `EMPTY_FRIDGE`;
  6. calcula subtotal, frete e total com a regra compartilhada (**frete R$ 0,00 só quando o modo é `retirada`**; na entrega, o frete do endereço; nunca o valor do corpo); total diferente do total visto responde 409 `TOTAL_CHANGED` com os avisos da revalidação e o total novo, e nada é criado;
  7. trava as cervejas do pedido em ordem fixa (pelo id da cerveja) e confere a quantidade disponível de cada uma; faltando alguma, responde 409 `OUT_OF_STOCK` com as cervejas que faltam, e nada é criado;
  8. cria o pedido "Aguardando pagamento" com o número "#LB" ([[pedidos-cliente]]), a validade de 30 minutos ([[pagamento]]), a forma de pagamento, a cópia dos itens (nome, preço e quantidade), o modo e, na entrega, a cópia do endereço (os campos naquele momento; editar ou excluir o endereço depois não muda o pedido), a cópia do nome e do telefone do perfil (para a entrega e o histórico; a cópia de dados pessoais está pendente, ver "Dados pessoais no pedido"), subtotal, frete e total;
  9. cria as reservas (uma por cerveja) e as baixas pendentes da Geladeira ([[pedidos-cliente]]).
- **Depois de criado,** não há cobrança ([[ADR-018-pagamento-simulado]], [[ADR-020-aviso-de-portfolio-no-pagamento]]): o site confirma o pagamento simulado na hora, pela rota do cliente, e o pedido vira "Pago". Se a confirmação falhar, o pedido fica "Aguardando pagamento" até o cliente ou o admin confirmar, expirar ou ser cancelado ([[pagamento]], [[admin]]).
- **Ajuste gravado mesmo sem pedido:** em `TOTAL_CHANGED` e `OUT_OF_STOCK`, os ajustes da revalidação (preço novo, cerveja que saiu, quantidade reduzida) são gravados na Geladeira da conta, como a revalidação já faz ([[geladeira]]), mesmo com o pedido não criado.
- **Respostas no site:** `TOTAL_CHANGED` e `OUT_OF_STOCK` voltam à página com os avisos da revalidação, com os mesmos textos da [[geladeira]] ("O preço de Maré Alta mudou", "Graviola Witbier não está mais disponível", "A quantidade de Maré Alta foi ajustada para 1"), e a Geladeira já ajustada; `PENDING_ORDER` leva a "Meus pedidos"; `OUT_OF_DELIVERY_AREA` mostra o aviso de fora da área na seção Entrega; `UNDERAGE` mostra "Venda proibida para menores de 18 anos."; `BIRTH_DATE_REQUIRED` leva a "Dados pessoais".
- Os logs da criação registram o id do pedido e o código do erro; nunca o endereço, a data de nascimento nem dados do cartão.

### Idempotência (LB-56)

- O site gera uma chave nova ao abrir a página e a mantém enquanto nada mudar (modo de entrega, endereço, método de pagamento, Geladeira ou total visto). Depois de qualquer resposta que **não criou** pedido (409, 422, erro ou tempo esgotado com resposta de erro), o site gera outra chave antes de tentar de novo; só repete a mesma chave quando a resposta não chegou (rede).
- A API guarda a chave só quando o pedido **é criado**: por cliente, por 24 horas, com um hash do corpo e a resposta. Erros não ficam guardados. Dados do cartão nunca chegam à API.
- A mesma chave do mesmo cliente com o mesmo corpo repete a resposta da criação (status e corpo), sem criar outro pedido nem outra reserva; duas requisições simultâneas com a mesma chave criam no máximo um pedido.
- A mesma chave com outro corpo responde 422 `IDEMPOTENCY_KEY_REUSED`. A chave de um cliente não tem efeito para outro.

### Quantidade disponível e esgotada (LB-38)

- **Quantidade disponível** = estoque físico menos as unidades reservadas em pedidos "Aguardando pagamento" ainda dentro da validade ([[GLOSSARY]]). A reserva de um pedido vencido não conta, mesmo antes de o pedido ser cancelado.
- O catálogo, a página de produto, a Geladeira e a criação do pedido usam a mesma regra: uma cerveja com tudo reservado aparece como esgotada ([[catalogo]]: selo "Esgotado", "Adicionar" desabilitado, no fim das listas).
- Ao confirmar o pagamento (na hora, pela rota do cliente, ou pela ação do admin; [[pagamento]]), a reserva vira baixa no estoque físico; ao cancelar ou expirar, a reserva é liberada ([[pagamento]], [[admin]]).

### Dados pessoais no pedido (LGPD)

> [!success] **Aprovado pelo Diego** (dado pessoal, LGPD, recomendada, 16/11): vale e vai ao site junto com o checkout.

- O pedido guarda a cópia do endereço, do nome e do telefone do cliente no momento da compra, e ela continua no pedido mesmo se o cliente editar ou excluir o endereço ou mudar o perfil depois (histórico e entrega).
- A Política de Privacidade ([[termos-privacidade]]) ganha, em "Quais dados coletamos": "os pedidos que você faz, com as cervejas, os valores e uma cópia do nome, do telefone e do endereço de entrega usados na compra, que continuam no pedido mesmo se você mudar o perfil ou excluir o endereço". Sem novo aceite, como em 12/11: muda a data de "última atualização" de `/privacidade` e a versão no `LEGAL_VERSIONS` no dia em que o checkout entrar no site. Recomendação do Spec, aprovada pelo Diego em 16/11.

### Juros do cartão

- 1x e 2x sem juros; de 3x a 12x, a taxa fixa da loja de 2,99% a.m. (tabela Price), só para mostrar (decisão do Diego de 13/11, opção B, sem gateway desde 15/11). Ver [[pagamento]].

## Fora de escopo

- Telas de Pix, cartão e boleto: não existem desde a opção A (14/12); o pagamento simulado e a tela "Pagamento confirmado" estão em [[pagamento]]. Cobrança, gateway e webhook não existem ([[ADR-018-pagamento-simulado]]). Confirmação e "Meus pedidos": [[pedidos-cliente]].
- Cupom (spec própria, [[cupons]]) e desconto de assinante (Pós-MVP). Boleto e Retirada existem **só como rótulo do design** (sem código de boleto, sem local de retirada).
- Prazo de entrega (LB-65), "Preferências de entrega" e agendamento.
- "Avise-me quando chegar".

## Referência visual

- **Telas 05 a 07 (antigas):** substituídas pela página única `finalizar_pedido_correto.png` (ver o aviso do início das regras).
- **Tela 29:** ver [[enderecos-entrega]].
- Normalizado ao padrão aprovado (regra da revisão em [[sequencia-telas]]); exemplos do design com cervejas fora do catálogo trocados pelas do seed.

## Seams de teste

> [!info] Proposta do Spec, vetável

- **Página** (site, unitário): estado do checkout (modo de entrega, endereço e método guardados na aba, chave de idempotência nova a cada mudança).
- **Frete e modo** (API, unitário e HTTP): modo ausente vale entrega; entrega sem `enderecoId` dá 422; retirada ignora `enderecoId`, não chama mapas e tem frete 0; valor de frete no corpo é ignorado; total diferente dá `TOTAL_CHANGED`; pedido sem `modo` no banco vale entrega.
- **Pedido** (domínio da API, unitário): totais, validade (vence a partir de 30:00), cópia dos itens e do endereço, número "#LB", baixas pendentes.
- **Criar o pedido** (API, caso de uso com repositórios em memória e relógio fake): maioridade, pedido pendente válido do mesmo cliente (409 `PENDING_ORDER`; pendente vencido não bloqueia), endereço de outro cliente, fora da área, Geladeira vazia, total diferente (409 sem criar, com o ajuste da revalidação gravado na Geladeira), cópia do nome e do telefone, preço e itens mandados pelo site ignorados, reserva vencida não conta, logs sem endereço nem data de nascimento. Sem a linha de configurações de entrega, responde 503 `DELIVERY_SETTINGS_MISSING` ([[enderecos-entrega]]), sem stack, e nada é criado.
- **Concorrência** (integração com banco real): N pedidos simultâneos para M unidades criam no máximo M pedidos; duas requisições simultâneas com a mesma chave criam um pedido; duas criações simultâneas do mesmo cliente com chaves diferentes (duas abas), soltas juntas por uma barreira no teste e com estoque suficiente, criam exatamente um pedido "Aguardando pagamento"; a outra responde 409 `PENDING_ORDER` com o mesmo id, sem segunda reserva. Pedidos de clientes diferentes com as mesmas duas cervejas em ordens inversas, com estoque suficiente, concluem os dois: os dois ficam "Aguardando pagamento", com uma reserva por cerveja cada, e o disponível final de cada cerveja é o estoque menos as duas reservas.
- **Idempotência** (HTTP, Supertest e banco real): mesma chave e mesmo corpo repetem status e corpo da criação; outro corpo com a mesma chave 422; a chave de A não vale para B; sem token 401; um `TOTAL_CHANGED` não guarda a chave, e a nova tentativa com chave nova e o total novo cria o pedido; o registro guardado tem o hash do corpo. No site: chave nova depois de 409 ou 422 e quando o total visto muda; mesma chave só na falha de rede.
- **Disponível** (integração): reservas válidas descontam, vencidas não; o catálogo mostra esgotada com tudo reservado.
- **Telas** (componente): fora da área com "Finalizar pedido" desabilitado, sem endereço, avisos da revalidação, sem data de nascimento, "Finalizar pedido" desabilitado enquanto envia, respostas 409 com os avisos na página.
- **E2E** (celular, 360 × 640): fluxo completo (Cartão, Pix e Boleto) até "Pagamento confirmado"; fora da área; Geladeira vazia; convidado vai a `/entrar` e volta; total mudado (o teste muda o preço pela API de teste entre abrir a página e finalizar); retirada sem endereço cadastrado finaliza com frete zero.

## Fatias, com dono e ordem

| # | Card | Dono | O que entrega |
| --- | --- | --- | --- |
| 1 | Contrato (LB-55, LB-56) | Back | PR só em `@leguele/shared`: schemas do pedido, do corpo de criar pedido e das respostas de erro; totais com a regra de frete |
| 2 | LB-56 (#32), domínio e banco | Back | Pedido, itens, reservas, histórico de status, chaves de idempotência e baixas pendentes (migration aditiva) |
| 3 | LB-56 (#32), criar pedido | Back | Caso de uso transacional com trava em ordem fixa, idempotência e a rota |
| 4 | LB-38 (#27) | Back | Quantidade disponível pelas reservas válidas no catálogo, no produto e na Geladeira |
| 5 | LB-55 (#31), site | Front | `/checkout` como página única (seu pedido, entrega ou retirada, pagamento só visual e "Finalizar pedido"), tela 29 e "Finalizar compra" da Geladeira ativado |

A 1 vem antes de tudo. A 3 depende da 2; a 4 pode andar junto com a 3. A 5 depende da 3 e do item 4 (endereços e frete).

Candidatos a ADR: a trava de linha em ordem fixa e a idempotência guardada no banco (fatia 3), se o Back escolher entre alternativas reais (ex.: trava de linha × atualização condicional do estoque).

## Decisões relacionadas

- [[pagamento]], [[pedidos-cliente]], [[enderecos-entrega]], [[dados-pessoais]], [[geladeira]], [[catalogo]], [[termos-privacidade]], [[admin]]
- [[mvp-corte]], [[sequencia-telas]], [[ADR-002-hospedagem-api]], [[ADR-018-pagamento-simulado]], [[ADR-009-guard-global-fechado]], [[ADR-010-validacao-com-zod]]

## Decisões tomadas sem consulta

Recomendações aplicadas pelo Spec em 13/11, pela regra do Diego ("sempre vá pelas recomendadas"); qualquer uma pode ser vetada.

- **Sem "Preferências de entrega"** (quem recebe e instruções ao entregador): o pedido não guarda texto livre do cliente.
- **Frete já na Entrega**, pelo endereço selecionado.
- **Outro endereço só para este pedido:** selecionar na Entrega não troca o padrão.
- **"Adicionar novo endereço"** passa por "Meus endereços" e volta à Entrega.
- **Cartão pré-selecionado, sem o selo "Recomendado"** (reconciliado em 15/12: o código abre em Cartão e lembra a última escolha do aparelho; a versão antiga dizia Pix).
- **Quantidades alteráveis na página** (design do Diego, 28/11; substitui "Revisão sem alterar quantidades").
- **Total visto no corpo:** total diferente na hora de criar o pedido responde 409 e mostra os avisos na página, sem criar o pedido.
- **Itens vindos da Geladeira da conta**, não do corpo.
- **Cópia do endereço no pedido.**
- **Chave de idempotência** gerada ao abrir a página, trocada a cada mudança e depois de toda resposta que não criou pedido; a API guarda só a do pedido criado, por 24 horas, com o hash do corpo; outro corpo com a mesma chave, 422.
- **Um pedido "Aguardando pagamento" por cliente:** abrir o checkout ou confirmar com um pendente válido leva a "Meus pedidos"; duas abas não criam dois.
- **Nome e telefone copiados no pedido**, junto com o endereço; texto novo da Política sobre os dados dos pedidos, sem novo aceite. **Aprovado pelo Diego** em 16/11 (LGPD, item 7).
- **Criação do pedido sem expirar pedidos** (a reserva vencida já não conta).
- **Avisos com os textos da revalidação da Geladeira**, sem textos novos para preço e esgotada.
- **Reserva vencida não conta** na quantidade disponível, mesmo antes do cancelamento.
- **"Finalizar pedido" vai direto a "Pagamento confirmado"** (opção A, decisão do Diego, ordem do Diego ao Orchestrator na virada de 14 para 15/12/2026: "siga com o recomendado", [[ADR-024-fluxo-direto-a-pagamento-confirmado]]): cria o pedido e o confirma pelo pagamento simulado, sem tela de Pix, cartão ou boleto. Substitui o "leva a Meus pedidos até as telas de pagamento existirem" (15/11).
- **Textos novos:** "Finalizar pedido", "Seu pedido", "Entrega ou retirada", "Pagamento (apenas visual)", "Cadastre um endereço para continuar." e "Adicionar endereço".

## Tickets propostos

Reconciliação das issues #31, #32 e #27, a pedir ao Orchestrator depois do merge desta spec (aprovação permanente para reconciliar issue com spec mergeada): link para esta spec e o recorte de cada card (no #31, sem prazo de entrega nem cupom, com o cartão entrando com o item 6; no #32, sem cupom nem desconto de assinante, com o total visto, um pendente por cliente e a cópia do endereço, do nome e do telefone; no #27, reserva vencida não conta). Nenhuma issue nova.
