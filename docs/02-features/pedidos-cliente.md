---
status: pronto
modulo: pedidos
card-notion: https://app.notion.com/p/3fd490a7ac7d81fb8dbbd75adec3634e
prioridade: P0
criado: 2026-11-13
issues:
  - "#37 LB-61"
  - "#108 LB-67"
tags:
  - feature
---

# Pedido confirmado e Meus pedidos

> [!info] Origem
> Item 7 da [[sequencia-telas]]. Derivada dos cards do Notion **LB-61** (#37, tela de pedido confirmado) e **LB-67** (#108, histórico de pedidos do cliente, no escopo reduzido do [[mvp-corte]]: lista com status, sem tempo real), e das telas 08 (Pedido confirmado) e 13 (Histórico de pedidos). A tela 09 (Acompanhar pedido) fica fora: o detalhe com linha do tempo (LB-68) é MVP+ e o tempo real (LB-69) é Pós-MVP. O e-mail de confirmação (LB-81, #103) depende da escolha de um provedor e fica como ponto em aberto. O pedido nasce no checkout (item 5, [[checkout]], LB-56) e passa a "Pago" pela ação "Confirmar pagamento" do admin (recomendação vetável de 15/11; o pagamento é só visual, [[ADR-018-pagamento-simulado]], e suas telas, item 6, são feitas por último); esta spec só lê pedidos. Os termos seguem o [[GLOSSARY]].

As perguntas de produto foram ao Diego em 13/11 pelo Orchestrator; as respostas estão em "Decisões do Diego (13/11)".

> [!info] Mudança de 1/12 (Fase 2 liberada pelo Diego: "Meus pedidos" e "Detalhe do pedido")
> O design novo de "Meus pedidos" é `Imagens/design correto/meus_pedidos_correto.png` e **prevalece sobre o texto antigo desta spec** na seção "Meus pedidos" (filtro por status, linhas só com número, data, total e selo, toque em qualquer pedido, vazio com "Ir ao catálogo"). O desenho traz o cabeçalho e a barra antigos: **valem a navegação de [[layout-loja]] (perfil à esquerda, 3 abas)**, não os do desenho. Quem abre a tela também chega pela "Conta rica" ([[conta]]).

> [!info] Mudança de 27/11 (ordem do Diego: completar todas as telas)
> A tela 09 entrou no MVP, em [[acompanhar-pedido]]: em "Meus pedidos", os pedidos que não estão "Aguardando pagamento" passam a ser tocáveis e levam a ela. O que esta spec diz de "só o Aguardando pagamento é tocável", de "sem Acompanhar pedido" e de "Fora de escopo: tela 09" vale **só até essa spec**; o resto desta spec segue como está.

## História de usuário

- **Como** cliente
- **Quero** ver a confirmação logo depois de pagar e, depois, a lista dos meus pedidos com o status de cada um
- **Para** ter certeza de que a compra deu certo e saber em que pé está cada pedido

## Cenários

```gherkin
# language: pt
Funcionalidade: Pedido confirmado e Meus pedidos

  Cenário: Confirmação de um pedido pago
    Dado que entrei na conta com 3 Maré Alta e 2 Cupuaçu Ale na Geladeira
    E criei o pedido "#LB482731" com subtotal de R$ 149,00 (3 × R$ 32,00 + 2 × R$ 26,50) e frete de R$ 13,00
    Quando o pagamento do pedido é aprovado e chego a "/pedido/{id}/confirmado"
    Então vejo "Pedido confirmado!", o número "#LB482731", a data e a hora do pedido, "5 itens", o subtotal R$ 149,00, o frete R$ 13,00 e o total R$ 162,00
    E a Geladeira da conta não tem mais as cervejas do pedido, e o contador do cabeçalho mostra 0

  Esquema do Cenário: Confirmação de pedido que não pode ser mostrado
    Dado <situacao>
    Quando abro "/pedido/{id}/confirmado"
    Então <resultado>

    Exemplos:
      | situacao                                                       | resultado                                                                                 |
      | que tenho um pedido "Aguardando pagamento" de Pix ainda válido  | sou levado à tela de pagamento desse pedido (item 6) e as cervejas continuam na Geladeira |
      | que tenho um pedido "Cancelado"                                | sou levado a "Meus pedidos"                                                               |
      | que o pedido é do cliente B e eu entrei como cliente A         | vejo a página "não encontrada" e nada do pedido de B aparece                              |
      | que estou sem sessão                                           | sou levado a "/entrar" e, depois de entrar como dono do pedido, volto à confirmação       |
      | que meu pedido de Pix venceu há 1 minuto e o cron ainda não rodou | o pedido passa a "Cancelado", sou levado a "Meus pedidos" e a Geladeira não muda          |

  Cenário: Meus pedidos do mais recente ao mais antigo
    Dado que fiz 3 pedidos: "#LB111111" em 01/11/2026 (Entregue), "#LB222222" em 05/11/2026 (Cancelado) e "#LB333333" em 10/11/2026 (Em preparo)
    Quando abro "Meus pedidos" em "/conta"
    Então vejo os 3 pedidos na ordem "#LB333333", "#LB222222", "#LB111111"
    E cada um mostra o número, a data e a hora, o selo do status em cor, o total e uma seta
    E ao tocar num pedido abro o detalhe dele ([[acompanhar-pedido]])

  Cenário: Filtrar os pedidos por status
    Dado que tenho pedidos "Pago", "Em preparo" e "Cancelado"
    Quando escolho "Em preparo" em "Filtrar por status"
    Então vejo só os pedidos "Em preparo"
    E com "Todos os pedidos" volto a ver todos

  Cenário: Meus pedidos sem nenhum pedido
    Dado que nunca fiz um pedido
    Quando abro "Meus pedidos"
    Então vejo "Você ainda não fez pedidos" e "Que tal escolher suas cervejas favoritas e fazer o seu primeiro pedido?"
    E o botão "Ir ao catálogo" me leva a "/catalogo"

  Cenário: A API só devolve os meus pedidos
    Dado que o cliente B tem 2 pedidos e eu, cliente A, tenho 1
    Quando peço à API a minha lista de pedidos e o pedido de B pelo id
    Então a lista traz só o meu pedido
    E o pedido de B responde "não encontrado"
```

## Regras de negócio

### Pedido e status

- **Número do pedido:** "#LB" seguido de 6 dígitos (ex.: "#LB482731"), sorteado e único (restrição de unicidade no banco; se o sorteio colidir, a API sorteia de novo), mostrado ao cliente e ao admin. É diferente do id do pedido, que vai na URL e não pode ser adivinhado. Decisão vetável (ver "Decisões tomadas sem consulta").
- **Status do pedido**, os mesmos para o cliente e o admin (LB-76, item 8):

  | Status | Quando | Selo |
  | --- | --- | --- |
  | Aguardando pagamento | pedido criado, pagamento ainda não aprovado ([[checkout]], LB-56) | neutro |
  | Pago | o admin confirmou o pagamento ([[pagamento]], LB-76) | sucesso |
  | Em preparo | o admin iniciou o preparo (LB-76) | atenção |
  | Saiu para entrega | o admin despachou (LB-76) | informação |
  | Entregue | o admin marcou a entrega (LB-76) | sucesso |
  | Cancelado | ~~Pix expirado (LB-60)~~ (histórico: sem Pix desde o [[ADR-024-fluxo-direto-a-pagamento-confirmado]]; o pedido "Aguardando pagamento" ainda expira pelo cron) ou cancelado pelo admin (LB-76) | neutro, apagado |

  As cores saem dos tokens existentes do `globals.css`; se faltar uma, o Front cria o token e o mostra em `/dev/tokens`. O Pix expirado vira "Cancelado" (pergunta 5).
- **Itens do pedido:** nome, preço e quantidade gravados no pedido no momento da compra (snapshot do LB-56). Uma cerveja renomeada, com preço novo ou desativada depois continua com o nome e o preço da compra nas telas desta spec. **Limitação conhecida:** o volume (`volumeMl`) e a imagem (`imagemUrl`) que o detalhe mostra por item vêm da cerveja **no momento da leitura**, não da compra: mostram a apresentação de hoje, e uma foto ou um volume corrigido pelo admin muda também os pedidos antigos. Só o nome e o preço ficam congelados. Cerveja sem imagem própria vem com `imagemUrl` nulo (imagem padrão da categoria) e cerveja desativada continua trazendo os dois (o pedido impede apagá-la). O pedido recém-criado (`POST /me/pedidos`) não traz os dois campos. Pendência vetável: gravar volume e imagem no snapshot do item se o histórico fiel importar (migration em produção é decisão do Diego).
- **Quantidade de itens:** soma das unidades ("1 item", "5 itens").
- **Datas:** dia e hora em que o pedido foi criado, no fuso de Maceió (America/Maceio), no formato "12/11/2026 • 21:42".
- **Valores:** subtotal, frete ("Grátis" quando zero) e total, como gravados no pedido. A linha de desconto entra com [[cupons]] (MVP+).

### Pagamento confirmado (nota do Diego, 1/12; Fase 2 liberada só para esta tela)

> [!important] Substitui a tela 08 no que conflitar
> Ao confirmar em "Finalizar pedido" ([[checkout]], [[pagamento]]), o cliente vai a uma **tela simples "Pagamento confirmado"**, na rota `/pedido/[id]/confirmado` (mesma rota e mesmas regras de acesso da tela 08 abaixo: conta, posse primeiro, 404 para pedido alheio). A tela 08 antiga (card "Pedido confirmado!") **deixa de valer**; o que a seção seguinte descreve de conteúdo é trocado por:

- **Título "Pagamento confirmado"**, ícone de sucesso e o número do pedido ("#LB482731").
- Resumo curto: quantidade de itens, subtotal, frete e total, como gravados no pedido.
- **Nenhum dado de cartão** (número, nome, validade, CVV, "final 1234"): nem na tela, nem na URL, nem em log.
- O aviso de projeto de portfólio ([[ADR-020-aviso-de-portfolio-no-pagamento]]) e os botões **"Meus pedidos"** (abre a **lista de pedidos**, `/conta/pedidos`) e **"Voltar ao catálogo"** (`/catalogo`).
- Sem previsão de entrega. O detalhe do pedido ([[acompanhar-pedido]]) foi liberado em 1/12, mas esta tela não o liga: o caminho até ele é "Meus pedidos".

Cenário (a regra acima, ainda sem Gherkin no bloco principal pelo limite de 6):

```gherkin
# language: pt
Funcionalidade: Pagamento confirmado

  Cenário: Confirmar o pedido leva à tela simples
    Dado que estou em "Finalizar pedido" com a Geladeira, a entrega e o pagamento preenchidos
    Quando toco no botão verde de confirmar
    Então abro "Pagamento confirmado" com o número do pedido e o total
    E não vejo nenhum dado de cartão
```

### Pedido confirmado (LB-61, tela 08), substituída pela seção acima no que conflitar

- **Rota** `/pedido/[id]/confirmado`. Exige conta (sem sessão, vai a `/entrar` e volta depois, como em [[cadastro-login]]).
- **Só para pedido pago:** a tela aparece quando o pedido está "Pago" ou em qualquer status depois dele (Em preparo, Saiu para entrega, Entregue). Pedido "Aguardando pagamento" leva à tela de pagamento desse pedido (item 6; até ela existir, feita por último, a "Meus pedidos"); pedido "Cancelado" leva a "Meus pedidos" (pergunta 2).
- **Posse primeiro:** a posse é conferida antes de qualquer desvio por status. Pedido de outro cliente, em qualquer status (Pago, Aguardando pagamento, Cancelado etc.), e id inexistente dão a mesma página "não encontrada" (404), sem redirecionar para pagamento ou "Meus pedidos" e sem dados do pedido no corpo, na URL de destino ou nos logs.
- **Conteúdo, de cima para baixo:**
  - título "Pedido confirmado!" e o texto "Pagamento aprovado! Seu pedido já está com a gente. Acompanhe o status em Meus pedidos." (pergunta 3);
  - número do pedido e data e hora;
  - sem previsão de entrega (pergunta 1: o prazo, LB-65, está fora do MVP);
  - resumo: quantidade de itens, cervejas com quantidade (ex.: "3× Maré Alta"), subtotal, frete e total;
  - botões "Meus pedidos" (primário, leva a `/conta/pedidos`) e "Voltar ao catálogo" (secundário, leva a `/catalogo`).
- **Recarregar** a página mostra a mesma confirmação enquanto o pedido existir; ela não depende de um estado guardado no navegador.
- **Geladeira depois do pagamento:** ao aprovar o pagamento (item 6), a API tira da Geladeira da conta as unidades do pedido que ainda estão lá, **uma única vez por pedido**, e preserva o que o cliente pôs depois de criar o pedido. Semântica:
  - ao criar o pedido, cada cerveja do pedido ganha uma **baixa pendente** igual à quantidade pedida;
  - se, antes da aprovação, o cliente diminui a quantidade dessa cerveja na Geladeira (ou a remove), a baixa pendente diminui na mesma medida, sem ficar negativa (com mais de um pedido aguardando, desconta primeiro do mais antigo);
  - ao aprovar, a API tira de cada cerveja a baixa pendente (sem deixar a quantidade negativa) e zera a baixa; a confirmação repetida (segundo toque do admin) não tira nada;
  - pedido cancelado (expirado ou pelo admin) descarta as baixas pendentes sem mexer na Geladeira;
  - abrir ou recarregar a confirmação nunca tira nada da Geladeira: só a aprovação tira.
- Exemplos (pedido de 2 Maré Alta):

  | Antes da aprovação | Geladeira depois de aprovar (1 ou 2 vezes) |
  | --- | --- |
  | nada muda (2) | 0 |
  | o cliente adiciona mais 1 (3) | 1 |
  | o cliente remove as 2 e recoloca 1 (1) | 1 |
  | o cliente diminui para 1 e depois adiciona 1 (2) | 1 |

- Na confirmação, o site lê a Geladeira de novo, e o contador do cabeçalho da loja ([[geladeira]]) mostra o que sobrou. Enquanto o pedido aguarda pagamento, a Geladeira não muda, para o cliente tentar de novo se o Pix expirar.

### Meus pedidos (LB-67, tela 13)

- **Rota** `/conta/pedidos` ("Meus pedidos"), aberta pelo link "Meus pedidos" em `/conta` e pelo botão da confirmação. Exige conta.
- **Lista** dos pedidos do cliente da sessão, do mais recente ao mais antigo (data de criação), inclusive os "Aguardando pagamento" e os "Cancelado". Um pedido "Aguardando pagamento" com o Pix já vencido aparece como "Cancelado" (checagem sob demanda, ver "API").
- **Cabeçalho e título** (design de 1/12): título "Meus pedidos" em script ("pedidos" em verde-limão) com o ícone de prancheta, o texto "Acompanhe o histórico e o status dos seus pedidos." e o fio com o lúpulo; cabeçalho e barra de [[layout-loja]] (a barra sem aba ativa).
- **Filtro** "Filtrar por status": seletor com "Todos os pedidos" (padrão) e os 6 status; mostra só os pedidos do status escolhido. Com um filtro sem resultado: "Nenhum pedido com este status." O **Back** decide se filtra na API (parâmetro `status`, mantendo a paginação estável) ou no site sobre as páginas já carregadas; o Spec recomenda a API.
- **Cada pedido** é uma linha inteira tocável (alvo de 44 px ou mais, com seta) com o ícone de sacola, o **número**, a **data e hora** ("Hoje, 18:42", "Ontem, 21:14" ou "dd/mm, hh:mm", no fuso de Maceió), o **total** e o **selo do status em cor** (Aguardando pagamento em âmbar com relógio, Pago e Entregue em verde com visto, Em preparo em amarelo com chapéu de cozinheiro, Saiu para entrega em azul com caminhão, Cancelado em vermelho com ×; as cores saem dos tokens, e falta de token passa pela vitrine `/dev/tokens`). **A linha não mostra mais a quantidade de itens nem os nomes das cervejas** (o design não os traz; decisão do Spec, vetável). **Qualquer pedido, inclusive "Aguardando pagamento", abre o detalhe** `/conta/pedidos/[id]` ([[acompanhar-pedido]]); onde esta spec dizia que "Aguardando pagamento" abre a tela de pagamento, **vale o detalhe**, que traz o botão "Confirmar pagamento".
- **Paginação:** 20 pedidos por vez; com mais, o botão "Carregar mais" traz os 20 seguintes no fim da lista, sem repetir nem pular pedido.
- **Vazio** (design de 1/12): cartão com a caixa e o lúpulo, o título "Você ainda não fez pedidos", o texto "Que tal escolher suas cervejas favoritas e fazer o seu primeiro pedido?" e o botão primário **"Ir ao catálogo →"** (`/catalogo`). O cartão só aparece sem pedidos (o desenho o mostra abaixo da lista como exemplo).
- **Erro ao carregar:** "Não foi possível carregar seus pedidos." e o botão "Tentar de novo".
- **Carregando:** skeleton de 3 cards.
- Sem "Comprar novamente" e sem o banner do Clube (pergunta 4). O filtro por status e o toque para o detalhe entraram em 1/12.

### API

- **Expiração sob demanda:** a lista e a leitura de um pedido aplicam antes a checagem de expiração do Pix ([[checkout]], LB-60): um pedido "Aguardando pagamento" com a validade vencida passa a "Cancelado" e libera a reserva na própria requisição, sem esperar o cron diário ([[ADR-002-hospedagem-api]]).
- **Lista:** rota do cliente que devolve só os pedidos do cliente da sessão, 20 por página, do mais recente ao mais antigo, com número, data, status, quantidade de itens, nomes das cervejas e total. O formato da paginação (cursor ou página) é do Back, desde que a ordem seja estável com pedidos criados no mesmo segundo.
- **Um pedido:** rota do cliente que devolve um pedido do cliente da sessão, com itens e valores; pedido de outro cliente ou inexistente responde 404.
- Sem token, 401 ([[guards-api]]). Os dados do pedido de outro cliente nunca aparecem na resposta nem no log.
- **Sem consulta pelo número:** o número do pedido ("#LB…") não é chave de acesso. Não existe rota, pública ou de cliente, que leia pedido pelo número; o cliente lê só pelo id e só os próprios ([[ADR-009-guard-global-fechado]]).

### E-mail de confirmação (LB-81, ponto em aberto)

> [!info] O LB-81 tem spec própria: [[email-pedido]]
> Envio ao ficar "Pago", falha do provedor sem afetar o pedido nem a confirmação e um e-mail só por pedido. O **provedor** segue pendente do Diego (custos e contas); o texto da tela 08 continua sem citar o e-mail.

## Fora de escopo

- Tela 09 (Acompanhar pedido), detalhe com linha do tempo (LB-68, MVP+) e status em tempo real (LB-69, Pós-MVP).
- E-mail de confirmação (LB-81, em [[email-pedido]]); WhatsApp.
- Filtros por status ou período, "Comprar novamente", pedidos do Clube e banner do Clube.
- Cupom e desconto de assinante.
- Cancelar pedido pelo cliente.

## Referência visual

- **Tela 08:** ícone de confirmação, título em Kaushan Script, cards de número e data, resumo com subtotal, frete e total, sem o card "Agora é só esperar!" (sem previsão, pergunta 1), sem "Acompanhar pedido" (vira o botão "Meus pedidos"), sem "Ver detalhes dos produtos" (as cervejas aparecem no próprio resumo), sem linha de cupom e sem a promessa de e-mail e WhatsApp. A barra inferior da loja aparece com Início, Catálogo, Geladeira e Conta, como no resto da loja.
- **Tela 13:** título "Meus pedidos" com voltar para `/conta`, cards com número, data, selo de status, quantidade e total. Sem chips de filtro, sem fotos das garrafas, sem "Comprar novamente", "Acompanhar pedido" e "Ver detalhes", e sem o banner do Clube.
- Normalizado ao padrão aprovado (regra da revisão em [[sequencia-telas]]).

## Seams de teste

> [!info] Proposta do Spec, vetável

- **Contrato** (shared, unitário): a lista de status com os rótulos, o texto da quantidade ("1 item", "5 itens"), o "e mais N" das cervejas e a data no fuso de Maceió (inclusive um pedido às 23:30 de Maceió, que em UTC já é o dia seguinte).
- **Leitura de pedidos** (API): casos de uso com repositório em memória e relógio fake (ordem do mais recente, paginação de 20 com 21 e 41 pedidos, pedidos no mesmo segundo, pedido aguardando com o Pix vencido, com o relógio fixo e o cron sem rodar, volta como "Cancelado" na lista e na leitura e não muda a Geladeira); rotas com Supertest e banco real: sem token 401; matriz de posse (pedido de outro cliente Pago, Aguardando pagamento e Cancelado, e id inexistente) com o mesmo 404 e nada do pedido no corpo nem no log; paginação com pedidos de A e B intercalados no tempo traz só os de A, sem buraco nem repetição; nenhuma rota responde a leitura pelo número. Pedidos criados direto no banco de teste, sem depender do checkout.
- **Geladeira ao aprovar** (API, entra com o item 6): caso de uso com repositório em memória: tira as cervejas do pedido e mantém o que entrou depois; as 4 linhas da tabela de exemplos, cada uma aprovando 1 e 2 vezes; diminuir com dois pedidos aguardando desconta do mais antigo; cancelamento descarta a baixa pendente. Os reds desta fatia entram com "Confirmar pagamento" do admin (LB-76).
- **Telas** (componente): pedido "Aguardando pagamento" tocável e levando ao pagamento, os outros não tocáveis; confirmação com frete e com "Grátis"; desvios da confirmação (aguardando, cancelado, Pix vencido, sem sessão) e a página "não encontrada" sem dados do pedido; recarregar a confirmação não chama nada que altere a Geladeira; lista com os 6 status, vazia, com erro e com "Carregar mais".
- **E2E** (celular, 360 × 640): confirmação de um pedido pago criado pela API de teste; pedido aguardando pagamento redireciona ao pagamento; pedido cancelado vai a "Meus pedidos"; sem sessão vai a `/entrar` e volta; pedido de outro cliente dá 404; "Meus pedidos" com 3 pedidos e vazio; tocar num pedido "Aguardando pagamento" da lista abre o pagamento dele.

## Fatias, com dono e ordem

| # | Card | Dono | O que entrega |
| --- | --- | --- | --- |
| 1 | Contrato (LB-61, LB-67) | Back | PR só em `@leguele/shared`: status e rótulos, schema da lista e do pedido, quantidade de itens, data no fuso de Maceió |
| 2 | LB-67 (#108), API | Back | Lista paginada e leitura de um pedido do cliente da sessão, sobre o modelo de pedido do LB-56 (item 5) |
| 3 | LB-67 (#108), site | Front | `/conta/pedidos` e o link "Meus pedidos" em `/conta` |
| 4 | LB-61 (#37), site | Front | `/pedido/[id]/confirmado`, com os desvios para "Meus pedidos" (provisório no lugar da tela de pagamento) e 404 |
| 5 | LB-61 (#37), API | Back | Baixa pendente na Geladeira ao criar o pedido e baixa única ao confirmar o pagamento; entra com "Confirmar pagamento" do admin (LB-76) |

A fatia 2 depende do modelo de pedido do item 5 (LB-56). A 3 depende da 2; a 4, só da 2: até a tela de pagamento existir (item 6, feito por último, [[pagamento]]), o pedido "Aguardando pagamento" desvia para "Meus pedidos", e o desvio passa à tela de pagamento quando ela entrar. A 5 se divide: a baixa pendente nasce com a criação do pedido (LB-56, item 5) e o desconto ao diminuir a Geladeira mexe na escrita da Geladeira da conta; a baixa única entra no PR de "Confirmar pagamento" do admin (LB-76).

Candidatos a ADR: nenhum.

## Decisões relacionadas

- [[checkout]], [[geladeira]], [[enderecos-entrega]], [[dados-pessoais]], [[cadastro-login]], [[guards-api]]
- [[mvp-corte]], [[sequencia-telas]], [[ADR-002-hospedagem-api]], [[ADR-009-guard-global-fechado]], [[ADR-010-validacao-com-zod]]

## Decisões do Diego (13/11)

Perguntas levadas pelo Orchestrator. Resposta do Diego: "todas as recomendadas".

1. **Previsão de entrega na confirmação: A.** Sem previsão: o prazo de entrega (LB-65) está fora do MVP, e o texto fixo (B) só valeria com um prazo dado pelo Diego.
2. **Quando a confirmação aparece: A.** Só com o pagamento aprovado; pedido aguardando volta à tela do pagamento; a Geladeira muda só quando o pagamento é aprovado.
3. **Texto do topo da tela 08: A.** "Pagamento aprovado! Seu pedido já está com a gente. Acompanhe o status em Meus pedidos." Sem promessa de e-mail nem WhatsApp.
4. **Escopo de "Meus pedidos": A.** Só o do card, com os nomes das duas primeiras cervejas e o pedido não tocável (exceto "Aguardando pagamento", pela resposta 3 de [[pagamento]], de 13/11); sem chips de status, sem "Comprar novamente", sem "Acompanhar pedido" e sem o banner do Clube.
5. **Pix expirado: A.** (histórico: sem tela de Pix desde o ADR-024; vale para o pedido vencido) Vira "Cancelado"; são 6 status (Aguardando pagamento, Pago, Em preparo, Saiu para entrega, Entregue, Cancelado).

As decisões abaixo, tomadas sem consulta, ficam valendo e continuam vetáveis pelo Diego.

## Decisões tomadas sem consulta

Recomendações aplicadas pelo Spec em 13/11; qualquer uma pode ser vetada.

- **Número do pedido** "#LB" + 6 dígitos sorteados e únicos, separado do id não adivinhável da URL.
- **"Acompanhar pedido" da tela 08 vira "Meus pedidos"**, porque a tela 09 está fora.
- **Geladeira ao aprovar, por baixa pendente:** a API tira só as unidades do pedido que continuam na Geladeira, uma vez por pedido; o que entrou depois fica, mesmo que seja a mesma cerveja.
- **Sem o card "Agora é só esperar!"** da tela 08: sem previsão (pergunta 1), ele ficaria sem conteúdo.
- **Pedido cancelado** na URL da confirmação leva a "Meus pedidos".
- **Lista inclui pedidos aguardando pagamento e cancelados.**
- **Datas no fuso de Maceió**, no formato "12/11/2026 • 21:42".
- **Textos novos:** "Pedido confirmado!", "Meus pedidos", "Voltar ao catálogo", "Você ainda não fez nenhum pedido.", "Ver catálogo", "Não foi possível carregar seus pedidos.", "Tentar de novo", "Carregar mais", "1 item"/"N itens" e "e mais N".

## Tickets propostos

Reconciliação das issues #37 e #108, a pedir ao Orchestrator depois do merge desta spec (aprovação permanente para reconciliar issue com spec mergeada): link para esta spec, os cenários e as regras de cada card; no #37, "Acompanhar pedido" vira "Meus pedidos" e a fatia 5 entra com o webhook (LB-59); no #108, sem filtros e sem pedidos do Clube. O #103 (LB-81) recebe uma nota de que espera a escolha do provedor. Nenhuma issue nova.
